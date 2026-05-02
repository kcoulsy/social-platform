import { db } from "@social-platform/db";
import { niche, nicheBan, nicheMember, nicheRule, nicheLink, nicheRelated } from "@social-platform/db/schema";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { getSessionUser } from "../lib/auth-helpers";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../lib/errors";
import { newId, validateNicheSlug } from "../lib/ids";
import { buildPageMeta, pageSchema, totalCount } from "../lib/pagination";
import { canAdministerNiche, canModerateNiche, getNicheRole, isSiteAdmin } from "../lib/permissions";
import { rateLimit } from "../middleware/rate-limit";
import { requireActiveUser } from "../middleware/require-active-user";
import { requireAuth } from "../middleware/require-auth";

const app = new Hono();

// ── List / search niches ──────────────────────────────────────────────────────
app.get("/", async (c) => {
  const { page, limit } = pageSchema.parse(c.req.query());
  const q = c.req.query("q")?.trim() ?? "";
  const offset = (page - 1) * limit;

  const where = q
    ? or(ilike(niche.slug, `%${q}%`), ilike(niche.name, `%${q}%`))
    : undefined;

  const rows = await db
    .select({
      id: niche.id,
      slug: niche.slug,
      name: niche.name,
      description: niche.description,
      iconPath: niche.iconPath,
      isNsfw: niche.isNsfw,
      memberCount: niche.memberCount,
      postCount: niche.postCount,
      createdAt: niche.createdAt,
      total: totalCount,
    })
    .from(niche)
    .where(and(where, sql`${niche.deletedAt} is null`))
    .orderBy(desc(niche.memberCount), desc(niche.createdAt))
    .limit(limit)
    .offset(offset);

  return c.json(buildPageMeta(rows, { page, limit }));
});

// ── Create niche ─────────────────────────────────────────────────────────────
const createSchema = z.object({
  slug: z.string().min(3).max(21),
  name: z.string().min(3).max(50),
  description: z.string().max(500).optional(),
  isNsfw: z.boolean().default(false),
});

app.post(
  "/",
  requireAuth,
  requireActiveUser,
  rateLimit({ key: "niche:create", limit: 3, windowMs: 60_000 }),
  async (c) => {
    const body = createSchema.parse(await c.req.json());
    const user = c.get("user");

    let slug: string;
    try {
      slug = validateNicheSlug(body.slug);
    } catch (e) {
      throw new ValidationError((e as Error).message);
    }

    const existing = await db.query.niche.findFirst({ where: eq(niche.slug, slug) });
    if (existing) throw new ConflictError("A niche with that slug already exists");

    const id = newId();
    const now = new Date();

    await db.transaction(async (tx) => {
      await tx.insert(niche).values({
        id,
        slug,
        name: body.name,
        description: body.description ?? null,
        isNsfw: body.isNsfw,
        createdById: user.id,
        memberCount: 1,
        createdAt: now,
        updatedAt: now,
      });

      await tx.insert(nicheMember).values({
        nicheId: id,
        userId: user.id,
        role: "owner",
        joinedAt: now,
      });
    });

    const created = await db.query.niche.findFirst({ where: eq(niche.id, id) });
    return c.json(created, 201);
  },
);

// ── Get niche by slug ─────────────────────────────────────────────────────────
app.get("/:slug", async (c) => {
  const slug = c.req.param("slug");
  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
  });
  if (!row) throw new NotFoundError("Niche not found");

  const user = await getSessionUser(c);
  let membership: { role: string } | null = null;
  if (user) {
    const m = await db.query.nicheMember.findFirst({
      where: and(eq(nicheMember.nicheId, row.id), eq(nicheMember.userId, user.id)),
      columns: { role: true },
    });
    membership = m ?? null;
  }

  return c.json({ ...row, viewerRole: membership?.role ?? null });
});

// ── Update niche ──────────────────────────────────────────────────────────────
const updateSchema = z.object({
  name: z.string().min(3).max(50).optional(),
  description: z.string().max(500).nullable().optional(),
  isNsfw: z.boolean().optional(),
  badgeHue: z.number().int().min(0).max(359).nullable().optional(),
});

app.patch("/:slug", requireAuth, requireActiveUser, async (c) => {
  const slug = c.req.param("slug");
  const user = c.get("user");

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
  });
  if (!row) throw new NotFoundError("Niche not found");
  if (!(await canAdministerNiche(user, row.id))) throw new ForbiddenError();

  const body = updateSchema.parse(await c.req.json());
  if (!Object.keys(body).length) throw new ValidationError("No fields to update");

  const updated = await db
    .update(niche)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(niche.id, row.id))
    .returning();

  return c.json(updated[0]);
});

// ── Delete niche (owner or site admin, soft delete) ───────────────────────────
app.delete("/:slug", requireAuth, requireActiveUser, async (c) => {
  const user = c.get("user");
  const slug = c.req.param("slug");

  const row = await db.query.niche.findFirst({ where: eq(niche.slug, slug) });
  if (!row) throw new NotFoundError("Niche not found");

  if (!isSiteAdmin(user) && !(await canAdministerNiche(user, row.id))) {
    throw new ForbiddenError();
  }

  await db.update(niche).set({ deletedAt: new Date() }).where(eq(niche.id, row.id));
  return c.json({ deleted: true });
});

// ── Join niche ────────────────────────────────────────────────────────────────
app.post("/:slug/join", requireAuth, requireActiveUser, async (c) => {
  const slug = c.req.param("slug");
  const user = c.get("user");

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
  });
  if (!row) throw new NotFoundError("Niche not found");

  const existing = await db.query.nicheMember.findFirst({
    where: and(eq(nicheMember.nicheId, row.id), eq(nicheMember.userId, user.id)),
  });
  if (existing) throw new ConflictError("Already a member");

  const ban = await db.query.nicheBan.findFirst({
    where: and(eq(nicheBan.nicheId, row.id), eq(nicheBan.userId, user.id)),
  });
  if (ban) {
    if (!ban.expiresAt || ban.expiresAt > new Date()) {
      throw new ForbiddenError("You are banned from this niche");
    }
  }

  await db.transaction(async (tx) => {
    await tx.insert(nicheMember).values({
      nicheId: row.id,
      userId: user.id,
      role: "member",
      joinedAt: new Date(),
    });
    await tx
      .update(niche)
      .set({ memberCount: sql`${niche.memberCount} + 1`, updatedAt: new Date() })
      .where(eq(niche.id, row.id));
  });

  return c.json({ joined: true });
});

// ── Leave niche ───────────────────────────────────────────────────────────────
app.delete("/:slug/leave", requireAuth, async (c) => {
  const slug = c.req.param("slug");
  const user = c.get("user");

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
  });
  if (!row) throw new NotFoundError("Niche not found");

  const membership = await db.query.nicheMember.findFirst({
    where: and(eq(nicheMember.nicheId, row.id), eq(nicheMember.userId, user.id)),
  });
  if (!membership) throw new NotFoundError("Not a member");
  if (membership.role === "owner") throw new ValidationError("Owner cannot leave; transfer ownership first");

  await db.transaction(async (tx) => {
    await tx
      .delete(nicheMember)
      .where(and(eq(nicheMember.nicheId, row.id), eq(nicheMember.userId, user.id)));
    await tx
      .update(niche)
      .set({ memberCount: sql`${niche.memberCount} - 1`, updatedAt: new Date() })
      .where(eq(niche.id, row.id));
  });

  return c.json({ left: true });
});

// ── List members ──────────────────────────────────────────────────────────────
app.get("/:slug/members", requireAuth, async (c) => {
  const slug = c.req.param("slug");
  const user = c.get("user");
  const { page, limit } = pageSchema.parse(c.req.query());

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
  });
  if (!row) throw new NotFoundError("Niche not found");
  if (!(await canModerateNiche(user, row.id))) throw new ForbiddenError();

  const offset = (page - 1) * limit;
  const rows = await db
    .select({
      userId: nicheMember.userId,
      role: nicheMember.role,
      joinedAt: nicheMember.joinedAt,
      total: totalCount,
    })
    .from(nicheMember)
    .where(eq(nicheMember.nicheId, row.id))
    .orderBy(nicheMember.joinedAt)
    .limit(limit)
    .offset(offset);

  return c.json(buildPageMeta(rows, { page, limit }));
});

// ── Set member role ───────────────────────────────────────────────────────────
const setRoleSchema = z.object({
  role: z.enum(["member", "moderator"]),
});

app.patch("/:slug/members/:userId", requireAuth, requireActiveUser, async (c) => {
  const slug = c.req.param("slug");
  const targetUserId = c.req.param("userId");
  const user = c.get("user");

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
  });
  if (!row) throw new NotFoundError("Niche not found");
  if (!(await canAdministerNiche(user, row.id))) throw new ForbiddenError();

  const { role } = setRoleSchema.parse(await c.req.json());

  const target = await db.query.nicheMember.findFirst({
    where: and(eq(nicheMember.nicheId, row.id), eq(nicheMember.userId, targetUserId)),
  });
  if (!target) throw new NotFoundError("Member not found");
  if (target.role === "owner") throw new ForbiddenError("Cannot change the owner's role");

  await db
    .update(nicheMember)
    .set({ role })
    .where(and(eq(nicheMember.nicheId, row.id), eq(nicheMember.userId, targetUserId)));

  return c.json({ userId: targetUserId, role });
});

// ── Kick member ───────────────────────────────────────────────────────────────
app.delete("/:slug/members/:userId", requireAuth, requireActiveUser, async (c) => {
  const slug = c.req.param("slug");
  const targetUserId = c.req.param("userId");
  const user = c.get("user");

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
  });
  if (!row) throw new NotFoundError("Niche not found");
  if (!(await canModerateNiche(user, row.id))) throw new ForbiddenError();

  const target = await db.query.nicheMember.findFirst({
    where: and(eq(nicheMember.nicheId, row.id), eq(nicheMember.userId, targetUserId)),
  });
  if (!target) throw new NotFoundError("Member not found");
  if (target.role === "owner") throw new ForbiddenError("Cannot kick the niche owner");

  const actorRole = await getNicheRole(row.id, user.id);
  if (actorRole === "moderator" && target.role === "moderator") {
    throw new ForbiddenError("Moderators cannot kick other moderators");
  }

  await db.transaction(async (tx) => {
    await tx
      .delete(nicheMember)
      .where(and(eq(nicheMember.nicheId, row.id), eq(nicheMember.userId, targetUserId)));
    await tx
      .update(niche)
      .set({ memberCount: sql`${niche.memberCount} - 1`, updatedAt: new Date() })
      .where(eq(niche.id, row.id));
  });

  return c.json({ kicked: true });
});

// ── Ban user ──────────────────────────────────────────────────────────────────
const banSchema = z.object({
  userId: z.string(),
  reason: z.string().max(500).optional(),
  expiresAt: z.coerce.date().nullable().optional(),
});

app.post("/:slug/bans", requireAuth, requireActiveUser, async (c) => {
  const slug = c.req.param("slug");
  const user = c.get("user");

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
  });
  if (!row) throw new NotFoundError("Niche not found");
  if (!(await canModerateNiche(user, row.id))) throw new ForbiddenError();

  const body = banSchema.parse(await c.req.json());

  const targetRole = await getNicheRole(row.id, body.userId);
  if (targetRole === "owner") throw new ForbiddenError("Cannot ban the niche owner");

  const actorRole = isSiteAdmin(user) ? "admin" : await getNicheRole(row.id, user.id);
  if (actorRole === "moderator" && targetRole === "moderator") {
    throw new ForbiddenError("Moderators cannot ban other moderators");
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(nicheBan)
      .values({
        nicheId: row.id,
        userId: body.userId,
        bannedById: user.id,
        reason: body.reason ?? null,
        expiresAt: body.expiresAt ?? null,
        createdAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [nicheBan.nicheId, nicheBan.userId],
        set: {
          bannedById: user.id,
          reason: body.reason ?? null,
          expiresAt: body.expiresAt ?? null,
          createdAt: new Date(),
        },
      });

    if (targetRole) {
      await tx
        .delete(nicheMember)
        .where(and(eq(nicheMember.nicheId, row.id), eq(nicheMember.userId, body.userId)));
      await tx
        .update(niche)
        .set({ memberCount: sql`${niche.memberCount} - 1`, updatedAt: new Date() })
        .where(eq(niche.id, row.id));
    }
  });

  return c.json({ banned: true });
});

// ── Unban user ────────────────────────────────────────────────────────────────
app.delete("/:slug/bans/:userId", requireAuth, requireActiveUser, async (c) => {
  const slug = c.req.param("slug");
  const targetUserId = c.req.param("userId");
  const user = c.get("user");

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
  });
  if (!row) throw new NotFoundError("Niche not found");
  if (!(await canModerateNiche(user, row.id))) throw new ForbiddenError();

  const ban = await db.query.nicheBan.findFirst({
    where: and(eq(nicheBan.nicheId, row.id), eq(nicheBan.userId, targetUserId)),
  });
  if (!ban) throw new NotFoundError("Ban not found");

  await db
    .delete(nicheBan)
    .where(and(eq(nicheBan.nicheId, row.id), eq(nicheBan.userId, targetUserId)));

  return c.json({ unbanned: true });
});

// ── Rules ──────────────────────────���───────────────────────────────��──────────
app.get("/:slug/rules", async (c) => {
  const slug = c.req.param("slug");
  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
    columns: { id: true },
  });
  if (!row) throw new NotFoundError("Niche not found");

  const rules = await db
    .select({ id: nicheRule.id, position: nicheRule.position, title: nicheRule.title, body: nicheRule.body })
    .from(nicheRule)
    .where(eq(nicheRule.nicheId, row.id))
    .orderBy(asc(nicheRule.position));

  return c.json(rules);
});

const rulesSchema = z.array(
  z.object({
    title: z.string().min(1).max(100),
    body: z.string().max(500).nullable().optional(),
  }),
).max(20);

app.put("/:slug/rules", requireAuth, requireActiveUser, async (c) => {
  const slug = c.req.param("slug");
  const user = c.get("user");

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
    columns: { id: true },
  });
  if (!row) throw new NotFoundError("Niche not found");
  if (!(await canAdministerNiche(user, row.id))) throw new ForbiddenError();

  const items = rulesSchema.parse(await c.req.json());

  await db.transaction(async (tx) => {
    await tx.delete(nicheRule).where(eq(nicheRule.nicheId, row.id));
    if (items.length) {
      await tx.insert(nicheRule).values(
        items.map((item, i) => ({
          nicheId: row.id,
          position: i,
          title: item.title,
          body: item.body ?? null,
        })),
      );
    }
  });

  const saved = await db
    .select({ id: nicheRule.id, position: nicheRule.position, title: nicheRule.title, body: nicheRule.body })
    .from(nicheRule)
    .where(eq(nicheRule.nicheId, row.id))
    .orderBy(asc(nicheRule.position));

  return c.json(saved);
});

// ── Links ────────────────────────────────────────────���────────────────────────
app.get("/:slug/links", async (c) => {
  const slug = c.req.param("slug");
  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
    columns: { id: true },
  });
  if (!row) throw new NotFoundError("Niche not found");

  const links = await db
    .select({ id: nicheLink.id, position: nicheLink.position, label: nicheLink.label, url: nicheLink.url })
    .from(nicheLink)
    .where(eq(nicheLink.nicheId, row.id))
    .orderBy(asc(nicheLink.position));

  return c.json(links);
});

const linksSchema = z.array(
  z.object({
    label: z.string().min(1).max(100),
    url: z.string().url().max(2048),
  }),
).max(20);

app.put("/:slug/links", requireAuth, requireActiveUser, async (c) => {
  const slug = c.req.param("slug");
  const user = c.get("user");

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
    columns: { id: true },
  });
  if (!row) throw new NotFoundError("Niche not found");
  if (!(await canAdministerNiche(user, row.id))) throw new ForbiddenError();

  const items = linksSchema.parse(await c.req.json());

  await db.transaction(async (tx) => {
    await tx.delete(nicheLink).where(eq(nicheLink.nicheId, row.id));
    if (items.length) {
      await tx.insert(nicheLink).values(
        items.map((item, i) => ({
          nicheId: row.id,
          position: i,
          label: item.label,
          url: item.url,
        })),
      );
    }
  });

  const saved = await db
    .select({ id: nicheLink.id, position: nicheLink.position, label: nicheLink.label, url: nicheLink.url })
    .from(nicheLink)
    .where(eq(nicheLink.nicheId, row.id))
    .orderBy(asc(nicheLink.position));

  return c.json(saved);
});

// ── Related niches ──────────────────────────────────────────────────��──────────
app.get("/:slug/related", async (c) => {
  const slug = c.req.param("slug");
  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
    columns: { id: true },
  });
  if (!row) throw new NotFoundError("Niche not found");

  const related = await db
    .select({
      id: niche.id,
      slug: niche.slug,
      name: niche.name,
      memberCount: niche.memberCount,
      badgeHue: niche.badgeHue,
    })
    .from(nicheRelated)
    .innerJoin(niche, and(eq(niche.id, nicheRelated.relatedNicheId), sql`${niche.deletedAt} is null`))
    .where(eq(nicheRelated.nicheId, row.id));

  return c.json(related);
});

const relatedSchema = z.array(z.string()).max(10);

app.put("/:slug/related", requireAuth, requireActiveUser, async (c) => {
  const slug = c.req.param("slug");
  const user = c.get("user");

  const row = await db.query.niche.findFirst({
    where: and(eq(niche.slug, slug), sql`${niche.deletedAt} is null`),
    columns: { id: true },
  });
  if (!row) throw new NotFoundError("Niche not found");
  if (!(await canAdministerNiche(user, row.id))) throw new ForbiddenError();

  const slugs = relatedSchema.parse(await c.req.json());

  const resolvedTargets: Array<{ id: string; slug: string; name: string; memberCount: number; badgeHue: number | null }> = [];
  for (const s of slugs) {
    const found = await db.query.niche.findFirst({
      where: and(eq(niche.slug, s), sql`${niche.deletedAt} is null`),
      columns: { id: true, slug: true, name: true, memberCount: true, badgeHue: true },
    });
    if (found && found.id !== row.id) resolvedTargets.push(found);
  }

  await db.transaction(async (tx) => {
    await tx.delete(nicheRelated).where(eq(nicheRelated.nicheId, row.id));
    if (resolvedTargets.length) {
      await tx.insert(nicheRelated).values(
        resolvedTargets.map((t) => ({ nicheId: row.id, relatedNicheId: t.id })),
      );
    }
  });

  return c.json(resolvedTargets);
});

export { app as nicheRoutes };
