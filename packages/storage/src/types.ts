export type MediaKind =
  | "post-image"
  | "post-video"
  | "avatar"
  | "niche-icon"
  | "niche-banner";

export type Variant = "original" | "thumbnail" | "medium" | "large";

export type StoragePrefix = "posts" | "users" | "niches";

export interface SavedFile {
  path: string;
  url: string;
  width?: number;
  height?: number;
  mimeType: string;
  sizeBytes: number;
}

export interface SaveArgs {
  prefix: StoragePrefix;
  id: string;
  variant: string;
  data: Buffer | Uint8Array;
  mimeType: string;
  width?: number;
  height?: number;
}

export interface StreamResult {
  stream: ReadableStream;
  size: number;
  mimeType: string;
}

export interface StorageService {
  save(args: SaveArgs): Promise<SavedFile>;
  urlFor(path: string): string;
  stream(path: string): Promise<StreamResult | null>;
  exists(path: string): Promise<boolean>;
  delete(path: string): Promise<void>;
  deletePrefix(prefix: string): Promise<void>;
}
