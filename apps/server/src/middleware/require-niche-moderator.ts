import { createMiddleware } from "hono/factory";
import { db } from "@social-platform/db";
import { niche } from "@social-platform/db/schema";
import { eq } from "drizzle-orm";
import { canModerateNiche } from "../lib/permissions";
import { ForbiddenError, NotFoundError } from "../lib/errors";
import type { SessionUser } from "../lib/auth-helpers";
import type { InferSelectModel } from "drizzle-orm";

type Niche = InferSelectModel<typeof niche>;

export const requireNicheModerator = createMiddleware<{
  Variables: { user: SessionUser; niche: Niche; nicheRole: string };
}>(async (c, next) => {
  const slug = c.req.param("slug") ?? "";
  const row = await db.query.niche.findFirst({ where: eq(niche.slug, slug) });
  if (!row) throw new NotFoundError("Niche not found");

  const user = c.get("user");
  const allowed = await canModerateNiche(user, row.id);
  if (!allowed) throw new ForbiddenError();

  c.set("niche", row);
  return next();
});
