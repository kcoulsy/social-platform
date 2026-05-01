import { mkdir, rm } from "node:fs/promises";
import path from "node:path";

import mime from "mime-types";

import type { SaveArgs, SavedFile, StorageService, StreamResult } from "./types";

const toForwardSlashes = (p: string) => p.replaceAll("\\", "/");

const SAFE_FILENAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,254}$/;
function assertSafeFilename(filename: string): void {
  if (!SAFE_FILENAME_RE.test(filename) || filename.includes("..")) {
    throw new Error(`Unsafe filename: ${filename}`);
  }
}

const SAFE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,254}$/;
function assertSafeId(id: string): void {
  if (!SAFE_ID_RE.test(id) || id.includes("..")) {
    throw new Error(`Unsafe id segment: ${id}`);
  }
}

export interface LocalStorageConfig {
  basePath: string;
  publicBase: string;
}

export function createLocalStorage(cfg: LocalStorageConfig): StorageService {
  if (!path.isAbsolute(cfg.basePath)) {
    throw new Error(`STORAGE_PATH must be an absolute path, got: ${cfg.basePath}`);
  }

  const base = toForwardSlashes(path.resolve(cfg.basePath));
  const publicBase = cfg.publicBase.replace(/\/$/, "");

  const join = (...segments: string[]) =>
    toForwardSlashes(path.join(base, ...segments));

  function resolveSafe(relPath: string): string {
    const cleaned = relPath.replace(/^\/+/, "");
    const abs = toForwardSlashes(path.resolve(base, cleaned));
    if (abs !== base && !abs.startsWith(`${base}/`)) {
      throw new Error(`Path escapes storage root: ${relPath}`);
    }
    return abs;
  }

  return {
    async save({ prefix, id, variant, data, mimeType, width, height }: SaveArgs): Promise<SavedFile> {
      assertSafeId(id);
      assertSafeFilename(variant);

      const key = `${prefix}/${id}/${variant}`;
      const dest = join(prefix, id, variant);
      await mkdir(path.dirname(dest), { recursive: true });
      await Bun.write(dest, data);

      return {
        path: key,
        url: `${publicBase}/${key}`,
        width,
        height,
        mimeType,
        sizeBytes: data.byteLength,
      };
    },

    urlFor(p: string): string {
      const clean = p.replace(/^\/+/, "");
      return `${publicBase}/${clean}`;
    },

    async stream(p: string): Promise<StreamResult | null> {
      const abs = resolveSafe(p);
      const file = Bun.file(abs);
      if (!(await file.exists())) return null;
      const mimeType = mime.lookup(abs) || "application/octet-stream";
      return {
        stream: file.stream(),
        size: file.size,
        mimeType,
      };
    },

    async exists(p: string): Promise<boolean> {
      const abs = resolveSafe(p);
      return Bun.file(abs).exists();
    },

    async delete(p: string): Promise<void> {
      const abs = resolveSafe(p);
      await rm(abs, { force: true });
    },

    async deletePrefix(prefix: string): Promise<void> {
      const abs = resolveSafe(prefix);
      await rm(abs, { recursive: true, force: true });
    },
  };
}
