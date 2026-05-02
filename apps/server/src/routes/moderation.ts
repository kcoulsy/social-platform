import { Hono } from "hono";
import { z } from "zod";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@social-platform/db";
import { comment, moderationAction, niche, nicheBan, post, report, user } from "@social-platform/db/schema";
import { requireAuth } from "../middleware/require-auth";
import { requireActiveUser } from "../middleware/require-active-user";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors";
import { newId } from "../lib/ids";
import { canModerateNiche } from "../lib/permissions";

async function loadNiche(slug: string) {
  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug.toLowerCase()), isNull(niche.deletedAt)),
  });
  if (!row) throw new NotFoundError("Niche not found");
  return row;
}


export const moderationRoutes = new Hono()

  .post("/n/:slug/mod/posts/:id/remove", requireAuth, requireActiveUser, async (c) => {
    const nicheRow = await loadNiche(c.req.param("slug"));
    if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
    const postId = c.req.param("id");
    const body = z.object({ reason: z.string().max(500).optional() }).parse(await c.req.json().catch(() => ({})));
    const row = await db.query.post.findFirst({ where: and(eq(post.id, postId), eq(post.nicheId, nicheRow.id)) });
    if (!row) throw new NotFoundError("Post not found");
    if (row.status !== "published") throw new ValidationError("Post not in published state");
    await db.transaction(async (tx) => {
      await tx.update(post).set({ status: "removed", removedReason: body.reason ?? null, removedById: c.var.user.id, removedAt: new Date() }).where(eq(post.id, postId));
      await tx.update(niche).set({ postCount: sql`GREATEST(${niche.postCount} - 1, 0)` }).where(eq(niche.id, nicheRow.id));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "post", targetId: postId, action: "remove", nicheId: nicheRow.id, reason: body.reason ?? null });
    });
    return c.json({ ok: true });
  })

  .post("/n/:slug/mod/posts/:id/restore", requireAuth, requireActiveUser, async (c) => {
    const nicheRow = await loadNiche(c.req.param("slug"));
    if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
    const postId = c.req.param("id");
    const row = await db.query.post.findFirst({ where: and(eq(post.id, postId), eq(post.nicheId, nicheRow.id)) });
    if (!row) throw new NotFoundError("Post not found");
    if (row.status !== "removed") throw new ValidationError("Post not removed");
    await db.transaction(async (tx) => {
      await tx.update(post).set({ status: "published", removedReason: null, removedById: null, removedAt: null }).where(eq(post.id, postId));
      await tx.update(niche).set({ postCount: sql`${niche.postCount} + 1` }).where(eq(niche.id, nicheRow.id));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "post", targetId: postId, action: "restore", nicheId: nicheRow.id, reason: null });
    });
    return c.json({ ok: true });
  })

  .post("/n/:slug/mod/posts/:id/pin",    requireAuth, requireActiveUser, makePinHandler(true))
  .post("/n/:slug/mod/posts/:id/unpin",  requireAuth, requireActiveUser, makePinHandler(false))
  .post("/n/:slug/mod/posts/:id/lock",   requireAuth, requireActiveUser, makeLockHandler(true))
  .post("/n/:slug/mod/posts/:id/unlock", requireAuth, requireActiveUser, makeLockHandler(false))

  .post("/n/:slug/mod/comments/:id/remove", requireAuth, requireActiveUser, async (c) => {
    const nicheRow = await loadNiche(c.req.param("slug"));
    if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
    const commentId = c.req.param("id");
    const body = z.object({ reason: z.string().max(500).optional() }).parse(await c.req.json().catch(() => ({})));
    const row = await db.query.comment.findFirst({
      where: eq(comment.id, commentId),
      with: { post: { columns: { nicheId: true } } },
    } as any);
    if (!row || (row as any).post?.nicheId !== nicheRow.id) throw new NotFoundError("Comment not found");
    if (row.status !== "published") throw new ValidationError("Comment not in published state");
    await db.transaction(async (tx) => {
      await tx.update(comment).set({ status: "removed", removedReason: body.reason ?? null, removedById: c.var.user.id, removedAt: new Date() }).where(eq(comment.id, commentId));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "comment", targetId: commentId, action: "remove", nicheId: nicheRow.id, reason: body.reason ?? null });
    });
    return c.json({ ok: true });
  })

  .post("/n/:slug/mod/comments/:id/restore", requireAuth, requireActiveUser, async (c) => {
    const nicheRow = await loadNiche(c.req.param("slug"));
    if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
    const commentId = c.req.param("id");
    const row = await db.query.comment.findFirst({
      where: eq(comment.id, commentId),
      with: { post: { columns: { nicheId: true } } },
    } as any);
    if (!row || (row as any).post?.nicheId !== nicheRow.id) throw new NotFoundError("Comment not found");
    if (row.status !== "removed") throw new ValidationError("Comment not removed");
    await db.transaction(async (tx) => {
      await tx.update(comment).set({ status: "published", removedReason: null, removedById: null, removedAt: null }).where(eq(comment.id, commentId));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "comment", targetId: commentId, action: "restore", nicheId: nicheRow.id, reason: null });
    });
    return c.json({ ok: true });
  })

  .get("/n/:slug/mod/bans", requireAuth, requireActiveUser, async (c) => {
    const nicheRow = await loadNiche(c.req.param("slug"));
    if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
    const limit = Math.min(100, Math.max(1, Number(c.req.query("limit") ?? 50) | 0));
    const page = Math.max(1, Number(c.req.query("page") ?? 1) | 0);
    const bans = await db.query.nicheBan.findMany({
      where: eq(nicheBan.nicheId, nicheRow.id),
      with: { user: { columns: { id: true, handle: true, name: true } } },
      orderBy: (t, { desc }) => [desc(t.createdAt)],
      limit,
      offset: (page - 1) * limit,
    });
    const items = bans.map((b) => ({
      id: b.userId,
      reason: b.reason,
      expiresAt: b.expiresAt,
      createdAt: b.createdAt,
      user: b.user,
    }));
    return c.json({ items, total: items.length });
  })

  .post("/n/:slug/mod/bans", requireAuth, requireActiveUser, async (c) => {
    const nicheRow = await loadNiche(c.req.param("slug"));
    if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
    const body = z.object({
      handle: z.string().min(1).optional(),
      userId: z.string().min(1).optional(),
      reason: z.string().max(500).optional(),
      expiresAt: z.coerce.date().optional(),
    }).parse(await c.req.json());
    if (!body.handle && !body.userId) throw new ValidationError("handle or userId required");
    const target = body.userId
      ? await db.query.user.findFirst({ where: eq(user.id, body.userId), columns: { id: true } })
      : await db.query.user.findFirst({ where: eq(user.handle, body.handle!), columns: { id: true } });
    if (!target) throw new NotFoundError("User not found");
    if (target.id === c.var.user.id) throw new ValidationError("Cannot ban yourself");
    await db.transaction(async (tx) => {
      await tx.insert(nicheBan).values({
        nicheId: nicheRow.id, userId: target.id, bannedById: c.var.user.id,
        reason: body.reason ?? null, expiresAt: body.expiresAt ?? null,
      }).onConflictDoUpdate({
        target: [nicheBan.nicheId, nicheBan.userId],
        set: { bannedById: c.var.user.id, reason: body.reason ?? null, expiresAt: body.expiresAt ?? null },
      });
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "user", targetId: target.id, action: "ban_niche", nicheId: nicheRow.id, reason: body.reason ?? null });
    });
    return c.json({ ok: true });
  })

  .delete("/n/:slug/mod/bans/:userId", requireAuth, requireActiveUser, async (c) => {
    const nicheRow = await loadNiche(c.req.param("slug"));
    if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
    const targetUserId = c.req.param("userId");
    await db.transaction(async (tx) => {
      await tx.delete(nicheBan).where(and(eq(nicheBan.nicheId, nicheRow.id), eq(nicheBan.userId, targetUserId)));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "user", targetId: targetUserId, action: "unban_niche", nicheId: nicheRow.id, reason: null });
    });
    return c.json({ ok: true });
  })

  .get("/n/:slug/mod/queue", requireAuth, requireActiveUser, async (c) => {
    const nicheRow = await loadNiche(c.req.param("slug"));
    if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
    const limit = Math.min(100, Math.max(1, Number(c.req.query("limit") ?? 50) | 0));
    const reportsPage = Math.max(1, Number(c.req.query("reportsPage") ?? 1) | 0);
    const removedPage = Math.max(1, Number(c.req.query("removedPage") ?? 1) | 0);
    const reports = await db.select().from(report)
      .where(and(eq(report.status, "open"), eq(report.nicheId, nicheRow.id)))
      .orderBy(sql`${report.createdAt} DESC`)
      .limit(limit).offset((reportsPage - 1) * limit);
    const removedPosts = await db.select().from(post)
      .where(and(eq(post.nicheId, nicheRow.id), eq(post.status, "removed")))
      .orderBy(sql`${post.removedAt} DESC`)
      .limit(limit).offset((removedPage - 1) * limit);
    return c.json({
      reports: { items: reports, page: reportsPage, limit },
      removedPosts: { items: removedPosts, page: removedPage, limit },
    });
  });

function makePinHandler(pin: boolean) {
  return async (c: any) => {
    const nicheRow = await loadNiche(c.req.param("slug"));
    if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
    const postId = c.req.param("id");
    const row = await db.query.post.findFirst({ where: and(eq(post.id, postId), eq(post.nicheId, nicheRow.id)) });
    if (!row) throw new NotFoundError("Post not found");
    await db.transaction(async (tx) => {
      await tx.update(post).set({ pinnedAt: pin ? new Date() : null }).where(eq(post.id, postId));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "post", targetId: postId, action: pin ? "pin" : "unpin", nicheId: nicheRow.id, reason: null });
    });
    return c.json({ ok: true });
  };
}

function makeLockHandler(lock: boolean) {
  return async (c: any) => {
    const nicheRow = await loadNiche(c.req.param("slug"));
    if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
    const postId = c.req.param("id");
    const row = await db.query.post.findFirst({ where: and(eq(post.id, postId), eq(post.nicheId, nicheRow.id)) });
    if (!row) throw new NotFoundError("Post not found");
    await db.transaction(async (tx) => {
      await tx.update(post).set({ lockedAt: lock ? new Date() : null }).where(eq(post.id, postId));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "post", targetId: postId, action: lock ? "lock" : "unlock", nicheId: nicheRow.id, reason: null });
    });
    return c.json({ ok: true });
  };
}
