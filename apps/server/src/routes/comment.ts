import { db } from "@social-platform/db";
import { comment, post, user, vote } from "@social-platform/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors";
import { newId } from "../lib/ids";
import { buildPageMeta, pageSchema, totalCount } from "../lib/pagination";
import { canModerateNiche } from "../lib/permissions";
import { getSessionUser } from "../lib/auth-helpers";
import { rateLimit } from "../middleware/rate-limit";
import { requireActiveUser } from "../middleware/require-active-user";
import { requireAuth } from "../middleware/require-auth";

const createSchema = z.object({
  body: z.string().min(1).max(10_000),
  parentCommentId: z.string().nullable().optional(),
});

const updateSchema = z.object({ body: z.string().min(1).max(10_000) });

export const commentRoutes = new Hono()

  .post(
    "/posts/:postId/comments",
    requireAuth,
    requireActiveUser,
    rateLimit({ key: "comment:create", limit: 30, windowMs: 60_000 }),
    rateLimit({ key: (c) => `comment:create:${c.req.param("postId")}`, limit: 5, windowMs: 60_000 }),
    async (c) => {
      const postId = c.req.param("postId");
      const body = createSchema.parse(await c.req.json());
      const userId = c.var.user.id;

      const postRow = await db.query.post.findFirst({
        where: eq(post.id, postId),
        columns: { id: true, status: true, lockedAt: true, nicheId: true },
      });
      if (!postRow || postRow.status !== "published") throw new NotFoundError("Post not found");
      if (postRow.lockedAt) throw new ForbiddenError("Post is locked");

      let parentPath = "";
      let depth = 0;
      if (body.parentCommentId) {
        const parent = await db.query.comment.findFirst({
          where: and(eq(comment.id, body.parentCommentId), eq(comment.postId, postId)),
          columns: { path: true, depth: true, status: true },
        });
        if (!parent) throw new NotFoundError("Parent comment not found");
        if (parent.status === "deleted") throw new NotFoundError("Parent comment not found");
        if (parent.depth >= 8) throw new ValidationError("Maximum reply depth reached");
        parentPath = parent.path;
        depth = parent.depth + 1;
      }

      const id = newId();
      const path = parentPath ? `${parentPath}.${id}` : id;

      await db.transaction(async (tx) => {
        await tx.insert(comment).values({
          id, postId, authorId: userId,
          parentCommentId: body.parentCommentId ?? null,
          path, depth, body: body.body,
          score: 0, upvoteCount: 0, downvoteCount: 0,
          status: "published",
        });
        await tx.update(post).set({ commentCount: sql`${post.commentCount} + 1` }).where(eq(post.id, postId));
      });

      return c.json({ id, path, depth }, 201);
    },
  )

  .get("/posts/:postId/comments", async (c) => {
    const postId = c.req.param("postId");
    const { page, limit } = pageSchema.parse({ page: c.req.query("page"), limit: c.req.query("limit") });
    const viewer = await getSessionUser(c);

    const postRow = await db.query.post.findFirst({
      where: eq(post.id, postId),
      columns: { id: true, status: true },
    });
    if (!postRow || postRow.status === "deleted") throw new NotFoundError("Post not found");

    const rows = await db
      .select({
        id: comment.id,
        parentCommentId: comment.parentCommentId,
        path: comment.path,
        depth: comment.depth,
        body: sql<string>`CASE WHEN ${comment.status} = 'removed' THEN '[removed]' ELSE ${comment.body} END`,
        status: comment.status,
        score: comment.score,
        upvoteCount: comment.upvoteCount,
        downvoteCount: comment.downvoteCount,
        createdAt: comment.createdAt,
        editedAt: comment.editedAt,
        authorId: user.id,
        authorHandle: user.handle,
        authorName: user.name,
        authorImage: user.image,
        viewerVote: viewer
          ? sql<number>`COALESCE((SELECT value FROM ${vote} WHERE target_type='comment' AND target_id = ${comment.id} AND user_id = ${viewer.id}), 0)`
          : sql<number>`0`,
        total: totalCount,
      })
      .from(comment)
      .innerJoin(user, eq(user.id, comment.authorId))
      .where(and(eq(comment.postId, postId), sql`${comment.status} <> 'deleted'`))
      .orderBy(sql`${comment.path}`)
      .limit(limit)
      .offset((page - 1) * limit);

    const items = rows.map((r) => ({
      id: r.id,
      parentCommentId: r.parentCommentId,
      path: r.path,
      depth: r.depth,
      body: r.body,
      status: r.status,
      score: r.score,
      upvoteCount: r.upvoteCount,
      downvoteCount: r.downvoteCount,
      createdAt: r.createdAt,
      editedAt: r.editedAt,
      author: { id: r.authorId, handle: r.authorHandle, name: r.authorName, imageUrl: r.authorImage },
      viewerVote: r.viewerVote,
      total: r.total,
    }));

    return c.json(buildPageMeta(items, { page, limit }));
  })

  .patch("/comments/:id", requireAuth, requireActiveUser, async (c) => {
    const id = c.req.param("id");
    const row = await db.query.comment.findFirst({ where: eq(comment.id, id) });
    if (!row || row.status !== "published") throw new NotFoundError("Comment not found");
    if (row.authorId !== c.var.user.id) throw new ForbiddenError();
    const body = updateSchema.parse(await c.req.json());
    await db.update(comment).set({ body: body.body, editedAt: new Date() }).where(eq(comment.id, id));
    return c.json({ ok: true });
  })

  .delete("/comments/:id", requireAuth, requireActiveUser, async (c) => {
    const id = c.req.param("id");
    const row = await db.query.comment.findFirst({
      where: eq(comment.id, id),
      with: { post: { columns: { nicheId: true } } },
    } as any);
    if (!row || row.status !== "published") throw new NotFoundError("Comment not found");
    const userId = c.var.user.id;
    const isAuthor = row.authorId === userId;
    const canMod = await canModerateNiche(c.var.user, (row as any).post.nicheId);
    if (!isAuthor && !canMod) throw new ForbiddenError();

    const reasonSchema = z.object({ reason: z.string().max(500).optional() }).optional();
    const parsed = reasonSchema.parse(await c.req.json().catch(() => ({})));

    await db.update(comment).set({
      status: isAuthor ? "deleted" : "removed",
      removedReason: !isAuthor ? (parsed?.reason ?? null) : null,
      removedById: !isAuthor ? userId : null,
      removedAt: new Date(),
    }).where(eq(comment.id, id));

    return c.json({ ok: true });
  });
