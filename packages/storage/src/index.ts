import { env } from "@social-platform/env/server";
import { createLocalStorage } from "./local-storage";
import { createR2Storage } from "./r2-storage";
import type { StorageService } from "./types";

export type {
  MediaKind,
  SaveArgs,
  SavedFile,
  StoragePrefix,
  StorageService,
  StreamResult,
  Variant,
} from "./types";
export { createLocalStorage } from "./local-storage";
export { createR2Storage } from "./r2-storage";

let _storage: StorageService | null = null;

export function createStorage(): StorageService {
  if (_storage) return _storage;
  if (env.STORAGE_DRIVER === "local") {
    _storage = createLocalStorage({
      basePath: env.STORAGE_PATH,
      publicBase: env.STORAGE_PUBLIC_URL,
    });
  } else {
    _storage = createR2Storage({
      accountId: env.R2_ACCOUNT_ID,
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      bucket: env.R2_BUCKET,
      publicUrl: env.R2_PUBLIC_URL,
    });
  }
  return _storage;
}
