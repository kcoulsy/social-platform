import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";

import type { SaveArgs, SavedFile, StorageService, StreamResult } from "./types";

export interface R2StorageConfig {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
}

export function createR2Storage(cfg: R2StorageConfig): StorageService {
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
    forcePathStyle: true,
  });

  const publicBase = cfg.publicUrl.replace(/\/$/, "");

  return {
    async save({ prefix, id, variant, data, mimeType, width, height }: SaveArgs): Promise<SavedFile> {
      const key = `${prefix}/${id}/${variant}`;
      await new Upload({
        client,
        params: {
          Bucket: cfg.bucket,
          Key: key,
          Body: data,
          ContentType: mimeType,
        },
      }).done();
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

    async stream(_path: string): Promise<StreamResult | null> {
      return null;
    },

    async exists(p: string): Promise<boolean> {
      try {
        await client.send(new HeadObjectCommand({ Bucket: cfg.bucket, Key: p }));
        return true;
      } catch {
        return false;
      }
    },

    async delete(p: string): Promise<void> {
      await client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: p }));
    },

    async deletePrefix(prefix: string): Promise<void> {
      let continuationToken: string | undefined;
      do {
        const list = await client.send(
          new ListObjectsV2Command({
            Bucket: cfg.bucket,
            Prefix: prefix,
            ContinuationToken: continuationToken,
          }),
        );
        const objects = (list.Contents ?? [])
          .map((o) => o.Key)
          .filter((k): k is string => typeof k === "string")
          .map((Key) => ({ Key }));
        if (objects.length > 0) {
          await client.send(
            new DeleteObjectsCommand({
              Bucket: cfg.bucket,
              Delete: { Objects: objects },
            }),
          );
        }
        continuationToken = list.IsTruncated ? list.NextContinuationToken : undefined;
      } while (continuationToken);
    },
  };
}
