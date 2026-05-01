import { useRef, useState } from "react";
import { uploadFile } from "@/lib/upload";

interface UploadResult {
  path: string;
  url: string;
  width: number;
  height: number;
  mimeType: string;
  sizeBytes: number;
}

interface ImageResult {
  original: UploadResult;
  thumbnail: UploadResult;
  medium: UploadResult;
  large: UploadResult;
}

interface VideoResult {
  original: UploadResult & { durationMs: number };
}

interface Props {
  kind: "image" | "video";
  onUpload: (result: ImageResult | VideoResult) => void;
  onClear: () => void;
}

function probeVideo(file: File): Promise<{ width: number; height: number; durationMs: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.src = url;
    video.onloadedmetadata = () => {
      const result = {
        width: video.videoWidth,
        height: video.videoHeight,
        durationMs: Math.round(video.duration * 1000),
      };
      URL.revokeObjectURL(url);
      resolve(result);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read video metadata"));
    };
  });
}

export function MediaUploader({ kind, onUpload, onClear }: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      if (kind === "video") {
        const meta = await probeVideo(file);
        const result = (await uploadFile("post-video", file)) as VideoResult & {
          original: { path: string; url: string; mimeType: string; sizeBytes: number };
        };
        onUpload({
          original: {
            ...result.original,
            width: meta.width,
            height: meta.height,
            durationMs: meta.durationMs,
          },
        });
        setPreview(null);
      } else {
        const result = (await uploadFile("post-image", file)) as ImageResult;
        onUpload(result);
        setPreview(result.thumbnail.url);
      }
    } catch (e) {
      setError((e as Error).message);
      onClear();
      setPreview(null);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept={kind === "image" ? "image/jpeg,image/png,image/webp" : "video/mp4,video/webm"}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />

      {preview ? (
        <div className="relative inline-block">
          <img
            src={preview}
            alt="preview"
            className="max-h-48 rounded-md bg-secondary object-contain ring-1 ring-foreground/10"
          />
          <button
            type="button"
            onClick={() => {
              setPreview(null);
              onClear();
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="absolute right-1 top-1 rounded bg-background/80 px-2 py-0.5 text-[11px] text-foreground ring-1 ring-foreground/10 backdrop-blur-sm transition-colors hover:bg-destructive/20 hover:text-destructive"
          >
            Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex h-24 w-full items-center justify-center rounded-md bg-card/30 text-xs text-muted-foreground ring-1 ring-dashed ring-foreground/15 transition-colors hover:bg-card/60 hover:text-foreground hover:ring-foreground/30 disabled:opacity-50"
        >
          {uploading ? "Uploading…" : `Click to upload ${kind}`}
        </button>
      )}

      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
