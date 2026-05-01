import { Hono } from "hono";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@social-platform/db";
import { comment, moderationAction, post, report, user } from "@social-platform/db/schema";
import { requireAuth } from "../middleware/require-auth";
import { requireActiveUser } from "../middleware/require-active-user";
import { rateLimit } from "../middleware/rate-limit";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors";
import { canModerateNiche } from "../lib/permissions";
import { newId } from "../lib/ids";

export const reportRoutes = new Hono()
  .post("/", requireAuth, requireActiveUser, rateLimit({ key: "report:create", limit: 20, windowMs: 3600_000 }), async (c) => {
    const body = z.object({
      targetType: z.enum(["post", "comment", "user"]),
      targetId: z.string().min(1),
      reason: z.string().min(1).max(500),
    }).parse(await c.req.json());

    let nicheId: string | null = null;
    if (body.targetType === "post") {
      const row = await db.query.post.findFirst({ where: eq(post.id, body.targetId), columns: { nicheId: true } });
      if (!row) throw new NotFoundError("Target not found");
      nicheId = row.nicheId;
    } else if (body.targetType === "comment") {
      const row = await db.query.comment.findFirst({
        where: eq(comment.id, body.targetId),
        with: { post: { columns: { nicheId: true } } },
      } as any);
      if (!row) throw new NotFoundError("Target not found");
      nicheId = (row as any).post?.nicheId ?? null;
    } else {
      const row = await db.query.user.findFirst({ where: eq(user.id, body.targetId), columns: { id: true } });
      if (!row) throw new NotFoundError("Target not found");
    }

    const id = newId();
    await db.insert(report).values({
      id, reporterId: c.var.user.id,
      targetType: body.targetType, targetId: body.targetId, nicheId,
      reason: body.reason, status: "open",
    });
    return c.json({ id }, 201);
  })

  .post("/:id/resolve", requireAuth, requireActiveUser, async (c) => {
    const id = c.req.param("id");
    const body = z.object({ outcome: z.enum(["resolved", "dismissed"]) }).parse(await c.req.json());
    const row = await db.query.report.findFirst({ where: eq(report.id, id) });
    if (!row) throw new NotFoundError("Report not found");
    if (c.var.user.role !== "admin") {
      if (!row.nicheId) throw new ValidationError("Site-scoped reports can only be resolved by admins");
      if (!await canModerateNiche(c.var.user, row.nicheId)) throw new ForbiddenError();
    }
    await db.transaction(async (tx) => {
      await tx.update(report).set({ status: body.outcome, resolvedById: c.var.user.id, resolvedAt: new Date() }).where(eq(report.id, id));
      await tx.insert(moderationAction).values({
        id: newId(), actorId: c.var.user.id,
        targetType: row.targetType as "post" | "comment" | "user",
        targetId: row.targetId,
        action: body.outcome === "resolved" ? "approve_report" : "dismiss_report",
        nicheId: row.nicheId, reason: null,
      });
    });
    return c.json({ ok: true });
  });
