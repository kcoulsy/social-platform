import { Hono } from "hono";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "@social-platform/db";
import { moderationAction, niche, user } from "@social-platform/db/schema";
import { requireAuth } from "../middleware/require-auth";
import { requireActiveUser } from "../middleware/require-active-user";
import { requireAdmin } from "../middleware/require-admin";
import { NotFoundError, ValidationError } from "../lib/errors";
import { newId } from "../lib/ids";
import { pageSchema, totalCount, buildPageMeta } from "../lib/pagination";

export const adminRoutes = new Hono()
  .use(requireAuth, requireActiveUser, requireAdmin)

  .post("/users/:id/ban", async (c) => {
    const id = c.req.param("id");
    if (id === c.var.user.id) throw new ValidationError("Cannot ban yourself");
    const target = await db.query.user.findFirst({ where: eq(user.id, id), columns: { id: true } });
    if (!target) throw new NotFoundError("User not found");
    const body = z.object({ reason: z.string().max(500).optional() }).parse(await c.req.json().catch(() => ({})));
    await db.transaction(async (tx) => {
      await tx.update(user).set({ bannedAt: new Date(), bannedReason: body.reason ?? null, bannedBy: c.var.user.id }).where(eq(user.id, id));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "user", targetId: id, action: "ban_site", nicheId: null, reason: body.reason ?? null });
    });
    return c.json({ ok: true });
  })

  .post("/users/:id/unban", async (c) => {
    const id = c.req.param("id");
    const target = await db.query.user.findFirst({ where: eq(user.id, id), columns: { id: true } });
    if (!target) throw new NotFoundError("User not found");
    await db.transaction(async (tx) => {
      await tx.update(user).set({ bannedAt: null, bannedReason: null, bannedBy: null }).where(eq(user.id, id));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "user", targetId: id, action: "unban_site", nicheId: null, reason: null });
    });
    return c.json({ ok: true });
  })

  .post("/users/:id/suspend", async (c) => {
    const id = c.req.param("id");
    if (id === c.var.user.id) throw new ValidationError("Cannot suspend yourself");
    const target = await db.query.user.findFirst({ where: eq(user.id, id), columns: { id: true } });
    if (!target) throw new NotFoundError("User not found");
    const body = z.object({ until: z.coerce.date(), reason: z.string().max(500).optional() }).parse(await c.req.json());
    await db.transaction(async (tx) => {
      await tx.update(user).set({ suspendedUntil: body.until }).where(eq(user.id, id));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "user", targetId: id, action: "suspend", nicheId: null, reason: body.reason ?? null });
    });
    return c.json({ ok: true });
  })

  .patch("/users/:id/role", async (c) => {
    const id = c.req.param("id");
    const body = z.object({ role: z.enum(["user", "admin"]) }).parse(await c.req.json());
    if (id === c.var.user.id) throw new ValidationError("Cannot change your own role");
    const target = await db.query.user.findFirst({ where: eq(user.id, id), columns: { id: true, role: true } });
    if (!target) throw new NotFoundError("User not found");
    if (target.role === "admin" && body.role === "user") {
      const result = await db.select({ count: sql<number>`count(*)::int` })
        .from(user).where(eq(user.role, "admin"));
      if ((result[0]?.count ?? 0) <= 1) throw new ValidationError("Cannot demote the last remaining admin");
    }
    await db.transaction(async (tx) => {
      await tx.update(user).set({ role: body.role }).where(eq(user.id, id));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "user", targetId: id, action: "role_change", nicheId: null, reason: `→ ${body.role}` });
    });
    return c.json({ ok: true });
  })

  .delete("/niches/:slug", async (c) => {
    const slug = c.req.param("slug").toLowerCase();
    const row = await db.query.niche.findFirst({ where: eq(niche.slug, slug) });
    if (!row) throw new NotFoundError("Niche not found");
    await db.transaction(async (tx) => {
      await tx.update(niche).set({ deletedAt: new Date() }).where(eq(niche.id, row.id));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "niche", targetId: row.id, action: "remove", nicheId: row.id, reason: null });
    });
    return c.json({ ok: true });
  })

  .post("/niches/:slug/restore", async (c) => {
    const slug = c.req.param("slug").toLowerCase();
    const row = await db.query.niche.findFirst({ where: eq(niche.slug, slug) });
    if (!row) throw new NotFoundError("Niche not found");
    await db.transaction(async (tx) => {
      await tx.update(niche).set({ deletedAt: null }).where(eq(niche.id, row.id));
      await tx.insert(moderationAction).values({ id: newId(), actorId: c.var.user.id, targetType: "niche", targetId: row.id, action: "restore", nicheId: row.id, reason: null });
    });
    return c.json({ ok: true });
  })

  .get("/audit", async (c) => {
    const { page, limit } = pageSchema.parse({ page: c.req.query("page"), limit: c.req.query("limit") });
    const rows = await db.select({
      id: moderationAction.id,
      actorId: moderationAction.actorId,
      targetType: moderationAction.targetType,
      targetId: moderationAction.targetId,
      action: moderationAction.action,
      nicheId: moderationAction.nicheId,
      reason: moderationAction.reason,
      createdAt: moderationAction.createdAt,
      total: totalCount,
    }).from(moderationAction)
      .orderBy(sql`${moderationAction.createdAt} DESC`)
      .limit(limit)
      .offset((page - 1) * limit);
    return c.json(buildPageMeta(rows, { page, limit }));
  });
