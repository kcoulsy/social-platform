import { createDb } from "@social-platform/db";
import * as schema from "@social-platform/db/schema/auth";
import { user as userTable } from "@social-platform/db/schema";
import { env } from "@social-platform/env/server";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { customAlphabet } from "nanoid";

const SUFFIX_GEN = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 4);

function baseHandleFromName(name: string): string {
  const cleaned = name.toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/^_+|_+$/g, "");
  const trimmed = cleaned.slice(0, 14);
  return trimmed.length >= 3 ? trimmed : `user_${SUFFIX_GEN()}`;
}

async function pickUniqueHandle(db: ReturnType<typeof createDb>, base: string): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const candidate = i === 0 ? base : `${base}_${SUFFIX_GEN()}`;
    const dup = await db.query.user.findFirst({ where: eq(userTable.handle, candidate), columns: { id: true } });
    if (!dup) return candidate;
  }
  return `user_${SUFFIX_GEN()}${SUFFIX_GEN()}`;
}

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
    databaseHooks: {
      user: {
        create: {
          after: async (newUser) => {
            if ((newUser as unknown as { handle?: string | null }).handle) return;
            const base = baseHandleFromName(newUser.name ?? "user");
            const handle = await pickUniqueHandle(db, base);
            await db.update(userTable).set({ handle }).where(eq(userTable.id, newUser.id));
          },
        },
      },
    },
    plugins: [],
  });
}

export const auth = createAuth();
