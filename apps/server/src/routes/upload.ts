import { db } from "@social-platform/db";
import { user } from "@social-platform/db/schema";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import sharp from "sharp";
import { openImage, processImage } from "../lib/image";
import { ValidationError } from "../lib/errors";
import { newId } from "../lib/ids";
import { rateLimit } from "../middleware/rate-limit";
import { requireActiveUser } from "../middleware/require-active-user";
import { requireAuth } from "../middleware/require-auth";
import { saveAvatar, saveNicheImage, savePostImageVariants, storage } from "../services/storage";

const KIND = z.enum(["post-image", "post-video", "avatar", "niche-icon", "niche-banner"]);
type Kind = z.infer<typeof KIND>;

const LIMITS: Record<Kind, { maxBytes: number; mimes: string[] }> = {
  "post-image":   { maxBytes: 10  * 1024 * 1024, mimes: ["image/jpeg", "image/png", "image/webp"] },
  "post-video":   { maxBytes: 100 * 1024 * 1024, mimes: ["video/mp4",  "video/webm"] },
  "avatar":       { maxBytes: 2   * 1024 * 1024, mimes: ["image/jpeg", "image/png", "image/webp"] },
  "niche-icon":   { maxBytes: 2   * 1024 * 1024, mimes: ["image/jpeg", "image/png", "image/webp"] },
  "niche-banner": { maxBytes: 5   * 1024 * 1024, mimes: ["image/jpeg", "image/png", "image/webp"] },
};

function sniffMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46
    && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return "image/webp";
  if (buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) return "video/mp4";
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return "video/webm";
  return null;
}

function extFor(mime: string): string {
  switch (mime) {
    case "image/jpeg": return "jpg";
    case "image/png":  return "png";
    case "image/webp": return "webp";
    case "video/mp4":  return "mp4";
    case "video/webm": return "webm";
    default: return "bin";
  }
}

export const uploadRoutes = new Hono()
  .use(requireAuth, requireActiveUser, rateLimit({ key: "upload", limit: 10, windowMs: 60_000 }))
  .post("/", async (c) => {
    const form = await c.req.parseBody();
    const kindRaw = form.kind;
    const file = form.file;

    if (!(file instanceof File)) throw new ValidationError("'file' field missing or not a file");
    const kindParsed = KIND.safeParse(kindRaw);
    if (!kindParsed.success) throw new ValidationError("Invalid 'kind'");
    const kind = kindParsed.data;

    const limit = LIMITS[kind];
    if (file.size > limit.maxBytes)
      throw new ValidationError(`File too large (max ${limit.maxBytes / 1024 / 1024}MB)`);
    if (!limit.mimes.includes(file.type))
      throw new ValidationError(`Unsupported MIME (${file.type})`);

    const buffer = Buffer.from(await file.arrayBuffer());
    const userId = c.var.user.id;

    const detected = sniffMime(buffer);
    if (!detected || detected !== file.type) {
      throw new ValidationError(
        `File contents don't match declared MIME (${file.type}); detected ${detected ?? "unknown"}`,
      );
    }

    if (kind === "post-image") {
      const set = await processImage(buffer, file.type);
      const tempId = newId();
      const saved = await savePostImageVariants(tempId, set, extFor(file.type));
      return c.json({
        kind,
        tempId,
        original:  { path: saved.original.path,  url: saved.original.url,  width: set.original.width,  height: set.original.height,  mimeType: file.type,        sizeBytes: set.original.sizeBytes  },
        thumbnail: { path: saved.thumbnail.path, url: saved.thumbnail.url, width: set.thumbnail.width, height: set.thumbnail.height, mimeType: "image/webp", sizeBytes: set.thumbnail.sizeBytes },
        medium:    { path: saved.medium.path,    url: saved.medium.url,    width: set.medium.width,    height: set.medium.height,    mimeType: "image/webp", sizeBytes: set.medium.sizeBytes    },
        large:     { path: saved.large.path,     url: saved.large.url,     width: set.large.width,     height: set.large.height,     mimeType: "image/webp", sizeBytes: set.large.sizeBytes     },
      });
    }

    if (kind === "post-video") {
      const tempId = newId();
      const saved = await storage.save({
        prefix: "posts",
        id: tempId,
        variant: `original.${extFor(file.type)}`,
        data: buffer,
        mimeType: file.type,
      });
      return c.json({
        kind,
        tempId,
        original: { path: saved.path, url: saved.url, mimeType: file.type, sizeBytes: buffer.byteLength },
      });
    }

    if (kind === "avatar") {
      let out: Buffer;
      let outMeta: sharp.Metadata;
      try {
        out = await openImage(buffer)
          .rotate()
          .resize({ width: 256, height: 256, fit: "cover" })
          .webp({ quality: 85 })
          .toBuffer();
        outMeta = await sharp(out).metadata();
      } catch {
        throw new ValidationError("Avatar image rejected (corrupt or exceeds pixel budget)");
      }
      const saved = await saveAvatar(userId, {
        data: out,
        mimeType: "image/webp",
        width: outMeta.width!,
        height: outMeta.height!,
      });
      const prev = (c.var.user as { avatarPath?: string }).avatarPath;
      if (prev && prev !== saved.path) storage.delete(prev).catch(() => {});
      await db
        .update(user)
        .set({ avatarPath: saved.path, image: saved.url })
        .where(eq(user.id, userId));
      return c.json({
        kind,
        path: saved.path,
        url: saved.url,
        width: outMeta.width,
        height: outMeta.height,
      });
    }

    if (kind === "niche-icon" || kind === "niche-banner") {
      const tempId = newId();
      const targetWidth = kind === "niche-icon" ? 256 : 1280;
      let out: Buffer;
      let outMeta: sharp.Metadata;
      try {
        out = await openImage(buffer)
          .rotate()
          .resize({ width: targetWidth })
          .webp({ quality: 85 })
          .toBuffer();
        outMeta = await sharp(out).metadata();
      } catch {
        throw new ValidationError(`${kind} image rejected (corrupt or exceeds pixel budget)`);
      }
      const saved = await saveNicheImage(tempId, kind === "niche-icon" ? "icon" : "banner", {
        data: out,
        mimeType: "image/webp",
        width: outMeta.width!,
        height: outMeta.height!,
      });
      return c.json({
        kind,
        tempId,
        path: saved.path,
        url: saved.url,
        width: outMeta.width,
        height: outMeta.height,
      });
    }

    throw new ValidationError("Unhandled kind");
  });
