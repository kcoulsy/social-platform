import { createStorage } from "@social-platform/storage";
import type { ProcessedImageSet } from "../lib/image";

const storage = createStorage();

export { storage };

export async function savePostImageVariants(postId: string, set: ProcessedImageSet, originalExt: string) {
  const [original, thumbnail, medium, large] = await Promise.all([
    storage.save({ prefix: "posts", id: postId, variant: `original.${originalExt}`, data: set.original.data, mimeType: set.original.mimeType, width: set.original.width, height: set.original.height }),
    storage.save({ prefix: "posts", id: postId, variant: `thumbnail.webp`, data: set.thumbnail.data, mimeType: "image/webp", width: set.thumbnail.width, height: set.thumbnail.height }),
    storage.save({ prefix: "posts", id: postId, variant: `medium.webp`,    data: set.medium.data,    mimeType: "image/webp", width: set.medium.width,    height: set.medium.height }),
    storage.save({ prefix: "posts", id: postId, variant: `large.webp`,     data: set.large.data,     mimeType: "image/webp", width: set.large.width,     height: set.large.height }),
  ]);
  return { original, thumbnail, medium, large };
}

export async function saveAvatar(userId: string, processedAvatar: { data: Buffer; mimeType: string; width: number; height: number }) {
  return storage.save({ prefix: "users", id: userId, variant: "avatar.webp", data: processedAvatar.data, mimeType: processedAvatar.mimeType, width: processedAvatar.width, height: processedAvatar.height });
}

export async function saveNicheImage(nicheId: string, kind: "icon" | "banner", processed: { data: Buffer; mimeType: string; width: number; height: number }) {
  return storage.save({ prefix: "niches", id: nicheId, variant: `${kind}.webp`, data: processed.data, mimeType: processed.mimeType, width: processed.width, height: processed.height });
}
