import { createMiddleware } from "hono/factory";
import { ForbiddenError } from "../lib/errors";
import { isSiteAdmin } from "../lib/permissions";
import type { SessionUser } from "../lib/auth-helpers";

export const requireAdmin = createMiddleware<{ Variables: { user: SessionUser } }>(async (c, next) => {
  const user = c.get("user");
  if (!isSiteAdmin(user)) throw new ForbiddenError();
  return next();
});
