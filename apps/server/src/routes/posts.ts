import { db } from "@social-platform/db";
import { niche, nicheBan, post, postMedia } from "@social-platform/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { ForbiddenError, NotFoundError } from "../lib/errors";
import { storage } from "../services/storage";
import { newId, postSlugFromTitle } from "../lib/ids";
import { rateLimit } from "../middleware/rate-limit";
import { requireActiveUser } from "../middleware/require-active-user";
import { requireAuth } from "../middleware/require-auth";

const IMAGE_ORIGINAL_MIME = z.enum(["image/jpeg", "image/png", "image/webp"]);
const VIDEO_ORIGINAL_MIME = z.enum(["video/mp4", "video/webm"]);

const mediaPathSchema = z.object({
  path: z.string().min(1),
  url: z.string().url(),
  width: z.number().int().min(1).max(10000),
  height: z.number().int().min(1).max(10000),
});

const createSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    nicheSlug: z.string(),
    title: z.string().min(1).max(200),
    body: z.string().min(1).max(40_000),
  }),
  z.object({
    type: z.literal("image"),
    nicheSlug: z.string(),
    title: z.string().min(1).max(200),
    body: z.string().max(2000).optional(),
    media: z.object({
      original: mediaPathSchema.extend({ mimeType: IMAGE_ORIGINAL_MIME, sizeBytes: z.number().int().min(1) }),
      thumbnail: mediaPathSchema.extend({ mimeType: z.literal("image/webp"), sizeBytes: z.number().int().min(1) }),
      medium: mediaPathSchema.extend({ mimeType: z.literal("image/webp"), sizeBytes: z.number().int().min(1) }),
      large: mediaPathSchema.extend({ mimeType: z.literal("image/webp"), sizeBytes: z.number().int().min(1) }),
    }),
  }),
  z.object({
    type: z.literal("video"),
    nicheSlug: z.string(),
    title: z.string().min(1).max(200),
    body: z.string().max(2000).optional(),
    media: z.object({
      original: z.object({
        path: z.string().min(1),
        url: z.string().url(),
        width: z.number().int().min(1).max(10000),
        height: z.number().int().min(1).max(10000),
        durationMs: z.number().int().min(1).max(4 * 60 * 60 * 1000),
        mimeType: VIDEO_ORIGINAL_MIME,
        sizeBytes: z.number().int().min(1),
      }),
    }),
  }),
]);

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  body: z.string().max(40_000).nullable().optional(),
});

const app = new Hono();

// ── Create post ───────────────────────────────────────────────────────────────
app.post(
  "/",
  requireAuth,
  requireActiveUser,
  rateLimit({ key: "post:create", limit: 10, windowMs: 3600_000 }),
  async (c) => {
    const body = createSchema.parse(await c.req.json());
    const user = c.get("user");
    const nicheSlug = body.nicheSlug.toLowerCase();

    const nicheRow = await db.query.niche.findFirst({
      where: and(eq(niche.slug, nicheSlug), isNull(niche.deletedAt)),
    });
    if (!nicheRow) throw new NotFoundError("Niche not found");

    const ban = await db.query.nicheBan.findFirst({
      where: and(eq(nicheBan.nicheId, nicheRow.id), eq(nicheBan.userId, user.id)),
    });
    if (ban && (!ban.expiresAt || ban.expiresAt > new Date())) {
      throw new ForbiddenError("You are banned from this niche");
    }

    const id = newId();
    const baseSlug = postSlugFromTitle(body.title);
    let postSlug = baseSlug;
    let resolved = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      const dup = await db.query.post.findFirst({
        where: and(eq(post.nicheId, nicheRow.id), eq(post.slug, postSlug)),
        columns: { id: true },
      });
      if (!dup) { resolved = true; break; }
      postSlug = `${baseSlug}-${newId().slice(0, 4)}`;
    }
    if (!resolved) postSlug = `${baseSlug}-${id.slice(0, 8)}`;

    const result = await db.transaction(async (tx) => {
      let mediaWidth: number | null = null;
      let mediaHeight: number | null = null;
      let mediaDurationMs: number | null = null;
      let thumbnailMediaId: string | null = null;
      const mediaInserts: (typeof postMedia.$inferInsert)[] = [];

      if (body.type === "image") {
        mediaWidth = body.media.original.width;
        mediaHeight = body.media.original.height;
        const thumbId = newId();
        thumbnailMediaId = thumbId;
        mediaInserts.push(
          { id: newId(), postId: id, variant: "original", path: body.media.original.path, width: body.media.original.width, height: body.media.original.height, mimeType: body.media.original.mimeType, sizeBytes: body.media.original.sizeBytes },
          { id: thumbId, postId: id, variant: "thumbnail", path: body.media.thumbnail.path, width: body.media.thumbnail.width, height: body.media.thumbnail.height, mimeType: body.media.thumbnail.mimeType, sizeBytes: body.media.thumbnail.sizeBytes },
          { id: newId(), postId: id, variant: "medium", path: body.media.medium.path, width: body.media.medium.width, height: body.media.medium.height, mimeType: body.media.medium.mimeType, sizeBytes: body.media.medium.sizeBytes },
          { id: newId(), postId: id, variant: "large", path: body.media.large.path, width: body.media.large.width, height: body.media.large.height, mimeType: body.media.large.mimeType, sizeBytes: body.media.large.sizeBytes },
        );
      } else if (body.type === "video") {
        mediaWidth = body.media.original.width;
        mediaHeight = body.media.original.height;
        mediaDurationMs = body.media.original.durationMs;
        mediaInserts.push({
          id: newId(), postId: id, variant: "original",
          path: body.media.original.path, width: body.media.original.width, height: body.media.original.height,
          mimeType: body.media.original.mimeType, sizeBytes: body.media.original.sizeBytes,
          durationMs: body.media.original.durationMs,
        });
      }

      await tx.insert(post).values({
        id, nicheId: nicheRow.id, authorId: user.id, type: body.type,
        title: body.title, slug: postSlug,
        body: "body" in body ? (body.body ?? null) : null,
        thumbnailMediaId, mediaWidth, mediaHeight, mediaDurationMs,
        score: 0, upvoteCount: 0, downvoteCount: 0, commentCount: 0,
        status: "published",
      });
      if (mediaInserts.length > 0) await tx.insert(postMedia).values(mediaInserts);
      await tx.update(niche).set({ postCount: sql`${niche.postCount} + 1` }).where(eq(niche.id, nicheRow.id));

      return { id, slug: postSlug, nicheSlug: nicheRow.slug };
    });

    return c.json(result, 201);
  },
);

// ── Get post ──────────────────────────────────────────────────────────────────
app.get("/:id", async (c) => {
  const id = c.req.param("id");
  const row = await db.query.post.findFirst({
    where: eq(post.id, id),
    with: {
      niche: true,
      author: { columns: { id: true, handle: true, name: true, image: true } },
      media: true,
    },
  });
  if (!row || row.status === "deleted") throw new NotFoundError("Post not found");
  return c.json({
    ...row,
    media: row.media.map((m) => ({ ...m, url: storage.urlFor(m.path) })),
  });
});

// ── Update post (author only) ─────────────────────────────────────────────────
app.patch("/:id", requireAuth, requireActiveUser, async (c) => {
  const id = c.req.param("id");
  const user = c.get("user");

  const row = await db.query.post.findFirst({ where: eq(post.id, id) });
  if (!row || row.status !== "published") throw new NotFoundError("Post not found");
  if (row.authorId !== user.id) throw new ForbiddenError("Not your post");

  const body = updateSchema.parse(await c.req.json());
  await db.update(post).set({
    title: body.title ?? row.title,
    body: body.body !== undefined ? body.body : row.body,
    editedAt: new Date(),
  }).where(eq(post.id, id));

  return c.json({ ok: true });
});

// ── Delete post (author soft-delete only) ─────────────────────────────────────
// Moderator removal lives at POST /api/n/:slug/mod/posts/:id/remove (Phase 10)
app.delete("/:id", requireAuth, requireActiveUser, async (c) => {
  const id = c.req.param("id");
  const user = c.get("user");

  const row = await db.query.post.findFirst({ where: eq(post.id, id) });
  if (!row || row.status !== "published") throw new NotFoundError("Post not found");
  if (row.authorId !== user.id) throw new ForbiddenError("Not your post");

  await db.transaction(async (tx) => {
    await tx.update(post).set({ status: "deleted", removedAt: new Date() }).where(eq(post.id, id));
    await tx.update(niche)
      .set({ postCount: sql`GREATEST(${niche.postCount} - 1, 0)` })
      .where(eq(niche.id, row.nicheId));
  });

  return c.json({ ok: true });
});

export { app as postRoutes };
