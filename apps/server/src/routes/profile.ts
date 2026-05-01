import { db } from "@social-platform/db";
import { comment, niche, nicheMember, post, user, vote } from "@social-platform/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { ConflictError, NotFoundError, ValidationError } from "../lib/errors";
import { validateHandle } from "../lib/ids";
import { buildPageMeta, pageSchema, totalCount } from "../lib/pagination";
import { requireActiveUser } from "../middleware/require-active-user";
import { requireAuth } from "../middleware/require-auth";

export const profileRoutes = new Hono()

  // Public profile — does NOT expose role to avoid admin enumeration
  .get("/users/:handle", async (c) => {
    const handle = c.req.param("handle").toLowerCase();
    const u = await db.query.user.findFirst({
      where: eq(user.handle, handle),
      columns: {
        id: true, name: true, handle: true, bio: true, image: true,
        createdAt: true, bannedAt: true,
      },
    });
    if (!u || u.bannedAt) throw new NotFoundError("User not found");

    const postCountRows = await db.select({ count: sql<number>`count(*)::int` })
      .from(post).where(and(eq(post.authorId, u.id), eq(post.status, "published")));
    const commentCountRows = await db.select({ count: sql<number>`count(*)::int` })
      .from(comment).where(and(eq(comment.authorId, u.id), eq(comment.status, "published")));

    return c.json({
      id: u.id, name: u.name, handle: u.handle, bio: u.bio, imageUrl: u.image,
      joinedAt: u.createdAt,
      counts: { posts: postCountRows[0]?.count ?? 0, comments: commentCountRows[0]?.count ?? 0 },
    });
  })

  .get("/users/:handle/posts", async (c) => {
    const handle = c.req.param("handle").toLowerCase();
    const u = await db.query.user.findFirst({ where: eq(user.handle, handle), columns: { id: true, bannedAt: true } });
    if (!u || u.bannedAt) throw new NotFoundError("User not found");
    const { page, limit } = pageSchema.parse({ page: c.req.query("page"), limit: c.req.query("limit") });
    const rows = await db.select({
      id: post.id, type: post.type, title: post.title, slug: post.slug,
      score: post.score, commentCount: post.commentCount, createdAt: post.createdAt,
      nicheId: niche.id, nicheSlug: niche.slug, nicheName: niche.name,
      total: totalCount,
    }).from(post)
      .innerJoin(niche, eq(niche.id, post.nicheId))
      .where(and(
        eq(post.authorId, u.id),
        eq(post.status, "published"),
        isNull(niche.deletedAt),
      ))
      .orderBy(sql`${post.createdAt} DESC`)
      .limit(limit).offset((page - 1) * limit);
    const items = rows.map(({ nicheId, nicheSlug, nicheName, ...r }) => ({
      ...r,
      niche: { id: nicheId, slug: nicheSlug, name: nicheName },
    }));
    return c.json(buildPageMeta(items, { page, limit }));
  })

  .patch("/me", requireAuth, requireActiveUser, async (c) => {
    const userId = c.var.user.id;
    const body = z.object({
      bio: z.string().max(500).nullable().optional(),
      handle: z.string().min(3).max(20).optional(),
    }).parse(await c.req.json());

    const updates: Record<string, unknown> = {};
    if (body.bio !== undefined) updates.bio = body.bio;
    if (body.handle !== undefined) {
      let cleanHandle: string;
      try {
        cleanHandle = validateHandle(body.handle);
      } catch (e) {
        throw new ValidationError(e instanceof Error ? e.message : "Invalid handle");
      }
      const currentUser = c.var.user as unknown as { handle?: string | null };
      if (cleanHandle !== currentUser.handle) {
        const dup = await db.query.user.findFirst({ where: eq(user.handle, cleanHandle), columns: { id: true } });
        if (dup) throw new ConflictError("Handle already taken");
        updates.handle = cleanHandle;
      }
    }
    if (Object.keys(updates).length === 0) return c.json({ ok: true, noop: true });
    await db.update(user).set(updates).where(eq(user.id, userId));
    return c.json({ ok: true });
  })

  .get("/me/niches", requireAuth, async (c) => {
    const userId = c.var.user.id;
    const rows = await db.select({
      id: niche.id, slug: niche.slug, name: niche.name, iconPath: niche.iconPath,
      role: nicheMember.role, joinedAt: nicheMember.joinedAt,
    }).from(nicheMember)
      .innerJoin(niche, eq(niche.id, nicheMember.nicheId))
      .where(and(eq(nicheMember.userId, userId), isNull(niche.deletedAt)))
      .orderBy(nicheMember.joinedAt);
    return c.json(rows);
  })

  .get("/me/votes", requireAuth, async (c) => {
    const userId = c.var.user.id;
    const targetType = z.enum(["post", "comment"]).optional().parse(c.req.query("targetType"));
    const { page, limit } = pageSchema.parse({ page: c.req.query("page"), limit: c.req.query("limit") });
    const rows = await db.select({
      targetType: vote.targetType, targetId: vote.targetId,
      value: vote.value, createdAt: vote.createdAt,
      total: totalCount,
    }).from(vote)
      .where(and(eq(vote.userId, userId), targetType ? eq(vote.targetType, targetType) : undefined))
      .orderBy(sql`${vote.createdAt} DESC`)
      .limit(limit).offset((page - 1) * limit);
    return c.json(buildPageMeta(rows, { page, limit }));
  });
