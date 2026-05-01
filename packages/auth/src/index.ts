import { createDb } from "@social-platform/db";
import * as schema from "@social-platform/db/schema/auth";
import { env } from "@social-platform/env/server";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

export function createAuth() {
  const db = createDb();

  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",

      schema: schema,
    }),
    trustedOrigins: [env.CORS_ORIGIN],
    emailAndPassword: {
      enabled: true,
    },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    advanced: {
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        httpOnly: true,
      },
    },
    user: {
      additionalFields: {
        handle:         { type: "string", required: false, input: false },
        bio:            { type: "string", required: false, input: true  },
        role:           { type: "string", required: false, input: false, defaultValue: "user" },
        avatarPath:     { type: "string", required: false, input: false },
        bannedAt:       { type: "date",   required: false, input: false },
        bannedReason:   { type: "string", required: false, input: false },
        bannedBy:       { type: "string", required: false, input: false },
        suspendedUntil: { type: "date",   required: false, input: false },
      },
    },
    plugins: [],
  });
}

export const auth = createAuth();
