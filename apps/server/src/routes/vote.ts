import { db } from "@social-platform/db";
import { comment, post, vote } from "@social-platform/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors";
import { rateLimit } from "../middleware/rate-limit";
import { requireActiveUser } from "../middleware/require-active-user";
import { requireAuth } from "../middleware/require-auth";

const voteValueSchema = z.union([z.literal(-1), z.literal(0), z.literal(1)]);

type VoteTargetType = "post" | "comment";

type VotableTable = typeof post | typeof comment;

async function applyVote(
  targetType: VoteTargetType,
  targetId: string,
  userId: string,
  newValue: -1 | 0 | 1,
  table: VotableTable,
) {
  const result = await db.transaction(async (tx) => {
    // Lock the target row first to serialize concurrent votes from the same user.
    const locked = await tx.execute(
      sql`SELECT id, status, author_id FROM ${table} WHERE id = ${targetId} FOR UPDATE`,
    );
    const target = locked.rows[0] as { id: string; status: string; author_id: string } | undefined;

    if (!target || target.status === "deleted") throw new NotFoundError("Target not found");
    if (target.status === "removed") throw new ForbiddenError("Cannot vote on removed content");
    if (target.author_id === userId) throw new ValidationError("Cannot vote on your own content");

    const prior = await tx.query.vote.findFirst({
      where: and(
        eq(vote.targetType, targetType),
        eq(vote.targetId, targetId),
        eq(vote.userId, userId),
      ),
      columns: { value: true },
    });

    const oldValue = prior?.value ?? 0;
    if (oldValue === newValue) return { viewerVote: newValue };

    if (newValue === 0) {
      await tx.delete(vote).where(
        and(eq(vote.targetType, targetType), eq(vote.targetId, targetId), eq(vote.userId, userId)),
      );
    } else if (oldValue === 0) {
      await tx.insert(vote).values({ targetType, targetId, userId, value: newValue });
    } else {
      await tx.update(vote)
        .set({ value: newValue })
        .where(and(eq(vote.targetType, targetType), eq(vote.targetId, targetId), eq(vote.userId, userId)));
    }

    const scoreDelta = newValue - oldValue;
    const upDelta = (newValue === 1 ? 1 : 0) - (oldValue === 1 ? 1 : 0);
    const downDelta = (newValue === -1 ? 1 : 0) - (oldValue === -1 ? 1 : 0);

    // Cast required: Drizzle's update builder doesn't accept a union type for the table arg.
    const t = table as typeof post;
    await tx.update(t).set({
      score: sql`${t.score} + ${scoreDelta}`,
      upvoteCount: sql`GREATEST(${t.upvoteCount} + ${upDelta}, 0)`,
      downvoteCount: sql`GREATEST(${t.downvoteCount} + ${downDelta}, 0)`,
    }).where(eq(t.id, targetId));

    return { viewerVote: newValue, scoreDelta, upDelta, downDelta };
  });

  return result;
}

const rl = rateLimit({ key: "vote", limit: 60, windowMs: 60_000 });

const app = new Hono();

app.put(
  "/post",
  requireAuth,
  requireActiveUser,
  rl,
  async (c) => {
    const { targetId, value } = z.object({
      targetId: z.string().min(1),
      value: voteValueSchema,
    }).parse(await c.req.json());

    const result = await applyVote("post", targetId, c.get("user").id, value, post);
    return c.json({ ok: true, ...result });
  },
);

app.put(
  "/comment",
  requireAuth,
  requireActiveUser,
  rl,
  async (c) => {
    const { targetId, value } = z.object({
      targetId: z.string().min(1),
      value: voteValueSchema,
    }).parse(await c.req.json());

    const result = await applyVote("comment", targetId, c.get("user").id, value, comment);
    return c.json({ ok: true, ...result });
  },
);

export { app as voteRoutes };
