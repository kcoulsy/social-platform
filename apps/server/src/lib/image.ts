import sharp from "sharp";
import { ValidationError } from "./errors";

// Cap pixel decode budget to defuse decompression-bomb attacks: 24 MP is enough
// for any legit user photo (sharp's default is 0.5 GP, which is far too generous).
sharp.concurrency(1);              // serialize sharp work to keep the request loop responsive
const MAX_INPUT_PIXELS = 24_000_000;

export interface ProcessedImage {
  data: Buffer;
  width: number;
  height: number;
  mimeType: string;
  sizeBytes: number;
}

export interface ProcessedImageSet {
  original: ProcessedImage;        // user's original bytes (re-encoded only if transform needed)
  thumbnail: ProcessedImage;       // 320w WebP
  medium: ProcessedImage;          // 800w WebP
  large: ProcessedImage;           // 1600w WebP
}

const MAX_DIM = 4096;

/** Open an input buffer with strict limits. Throws ValidationError (→ 400) on bombs / malformed input. */
export function openImage(buffer: Buffer) {
  return sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "truncated" });
}

export async function processImage(buffer: Buffer, originalMime: string): Promise<ProcessedImageSet> {
  let meta;
  try {
    meta = await openImage(buffer).metadata();
  } catch (e) {
    throw new ValidationError("Image rejected (corrupt, truncated, or exceeds pixel budget)");
  }
  if (!meta.width || !meta.height) throw new ValidationError("Could not read image dimensions");

  // EXIF strip: sharp strips metadata by default. Do NOT call `.withMetadata()` —
  // counter-intuitively, that PRESERVES metadata. `.rotate()` first applies the EXIF orientation
  // before we drop it.
  const needsCap = meta.width > MAX_DIM || meta.height > MAX_DIM;
  const originalPipeline = openImage(buffer).rotate();
  const originalBuf = needsCap
    ? await originalPipeline.resize({ width: MAX_DIM, height: MAX_DIM, fit: "inside" }).toBuffer()
    : await originalPipeline.toBuffer();
  const originalOut = await openImage(originalBuf).metadata();

  const variant = async (width: number) => {
    const pipeline = openImage(buffer).rotate();
    const sized = meta.width! < width
      ? pipeline.webp({ quality: 82 })                                          // skip upscale
      : pipeline.resize({ width }).webp({ quality: 82 });
    const buf = await sized.toBuffer();
    const m = await openImage(buf).metadata();
    return { data: buf, width: m.width!, height: m.height!, mimeType: "image/webp", sizeBytes: buf.byteLength };
  };

  return {
    original: {
      data: originalBuf,
      width: originalOut.width!,
      height: originalOut.height!,
      mimeType: originalMime,
      sizeBytes: originalBuf.byteLength,
    },
    thumbnail: await variant(320),
    medium: await variant(800),
    large: await variant(1600),
  };
}
