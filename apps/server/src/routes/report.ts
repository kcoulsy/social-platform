import { Hono } from "hono";
import { z } from "zod";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@social-platform/db";
import { comment, moderationAction, niche, post, report, user } from "@social-platform/db/schema";
import { requireAuth } from "../middleware/require-auth";
import { requireActiveUser } from "../middleware/require-active-user";
import { rateLimit } from "../middleware/rate-limit";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors";
import { canModerateNiche } from "../lib/permissions";
import { newId } from "../lib/ids";

export const reportRoutes = new Hono()
  .get("/", requireAuth, requireActiveUser, async (c) => {
    const nicheSlug = c.req.query("nicheSlug");
    const status = c.req.query("status") ?? "open";
    const limit = Math.min(100, Math.max(1, Number(c.req.query("limit") ?? 50) | 0));
    const page = Math.max(1, Number(c.req.query("page") ?? 1) | 0);

    let nicheId: string | undefined;
    if (nicheSlug) {
      const nicheRow = await db.query.niche.findFirst({
        where: and(eq(niche.slug, nicheSlug.toLowerCase()), isNull(niche.deletedAt)),
        columns: { id: true },
      });
      if (!nicheRow) throw new NotFoundError("Niche not found");
      if (!await canModerateNiche(c.var.user, nicheRow.id)) throw new ForbiddenError();
      nicheId = nicheRow.id;
    } else if (c.var.user.role !== "admin") {
      throw new ForbiddenError();
    }

    const where = and(
      eq(report.status, status),
      nicheId ? eq(report.nicheId, nicheId) : undefined,
    );

    const reports = await db.query.report.findMany({
      where,
      with: { reporter: { columns: { id: true, handle: true } } },
      orderBy: (t, { desc }) => [desc(t.createdAt)],
      limit,
      offset: (page - 1) * limit,
    });

    const postIds = reports.filter((r) => r.targetType === "post").map((r) => r.targetId);
    const commentIds = reports.filter((r) => r.targetType === "comment").map((r) => r.targetId);

    const [posts, comments] = await Promise.all([
      postIds.length
        ? db.query.post.findMany({ where: inArray(post.id, postIds), columns: { id: true, title: true, status: true, slug: true } })
        : [],
      commentIds.length
        ? db.query.comment.findMany({ where: inArray(comment.id, commentIds), columns: { id: true, body: true, status: true } })
        : [],
    ]);

    const postMap = Object.fromEntries(posts.map((p) => [p.id, p]));
    const commentMap = Object.fromEntries(comments.map((c) => [c.id, c]));

    const items = reports.map((r) => ({
      id: r.id,
      reason: r.reason,
      status: r.status,
      createdAt: r.createdAt,
      reporter: r.reporter,
      post: r.targetType === "post" ? postMap[r.targetId] : undefined,
      comment: r.targetType === "comment" ? commentMap[r.targetId] : undefined,
    }));

    return c.json({ items, total: items.length });
  })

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
    const body = z.object({
      outcome: z.enum(["resolved", "dismissed"]).optional(),
      action: z.enum(["dismiss", "remove"]).optional(),
    }).parse(await c.req.json());
    const outcome = body.outcome ?? (body.action === "dismiss" ? "dismissed" : "resolved");
    const row = await db.query.report.findFirst({ where: eq(report.id, id) });
    if (!row) throw new NotFoundError("Report not found");
    if (c.var.user.role !== "admin") {
      if (!row.nicheId) throw new ValidationError("Site-scoped reports can only be resolved by admins");
      if (!await canModerateNiche(c.var.user, row.nicheId)) throw new ForbiddenError();
    }
    await db.transaction(async (tx) => {
      await tx.update(report).set({ status: outcome, resolvedById: c.var.user.id, resolvedAt: new Date() }).where(eq(report.id, id));
      await tx.insert(moderationAction).values({
        id: newId(), actorId: c.var.user.id,
        targetType: row.targetType as "post" | "comment" | "user",
        targetId: row.targetId,
        action: outcome === "resolved" ? "approve_report" : "dismiss_report",
        nicheId: row.nicheId, reason: null,
      });
    });
    return c.json({ ok: true });
  });
