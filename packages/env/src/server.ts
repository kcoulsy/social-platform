import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

// t3-env's `server` field doesn't natively accept a `z.discriminatedUnion`
const rawEnv = createEnv({
  server: {
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    CORS_ORIGIN: z.url(),
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),

    STORAGE_DRIVER: z.enum(["local", "r2"]),
    STORAGE_PATH: z.string().min(1).optional(),
    STORAGE_PUBLIC_URL: z.url().optional(),

    R2_ACCOUNT_ID: z.string().min(1).optional(),
    R2_ACCESS_KEY_ID: z.string().min(1).optional(),
    R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    R2_BUCKET: z.string().min(1).optional(),
    R2_PUBLIC_URL: z.url().optional(),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});

function assertStorageEnv(e: typeof rawEnv) {
  if (e.STORAGE_DRIVER === "local") {
    const missing: string[] = [];
    if (!e.STORAGE_PATH) missing.push("STORAGE_PATH");
    if (!e.STORAGE_PUBLIC_URL) missing.push("STORAGE_PUBLIC_URL");
    if (missing.length) {
      throw new Error(
        `Invalid storage env: STORAGE_DRIVER=local requires ${missing.join(", ")}`,
      );
    }
    return e as typeof e & {
      STORAGE_DRIVER: "local";
      STORAGE_PATH: string;
      STORAGE_PUBLIC_URL: string;
    };
  }
  const missing: string[] = [];
  if (!e.R2_ACCOUNT_ID) missing.push("R2_ACCOUNT_ID");
  if (!e.R2_ACCESS_KEY_ID) missing.push("R2_ACCESS_KEY_ID");
  if (!e.R2_SECRET_ACCESS_KEY) missing.push("R2_SECRET_ACCESS_KEY");
  if (!e.R2_BUCKET) missing.push("R2_BUCKET");
  if (!e.R2_PUBLIC_URL) missing.push("R2_PUBLIC_URL");
  if (missing.length) {
    throw new Error(
      `Invalid storage env: STORAGE_DRIVER=r2 requires ${missing.join(", ")}`,
    );
  }
  return e as typeof e & {
    STORAGE_DRIVER: "r2";
    R2_ACCOUNT_ID: string;
    R2_ACCESS_KEY_ID: string;
    R2_SECRET_ACCESS_KEY: string;
    R2_BUCKET: string;
    R2_PUBLIC_URL: string;
  };
}

export const env = assertStorageEnv(rawEnv);
