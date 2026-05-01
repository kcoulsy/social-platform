import { createMiddleware } from "hono/factory";
import { getSessionUser } from "../lib/auth-helpers";
import { UnauthorizedError } from "../lib/errors";
import type { SessionUser } from "../lib/auth-helpers";

export const requireAuth = createMiddleware<{ Variables: { user: SessionUser } }>(async (c, next) => {
  const user = await getSessionUser(c);
  if (!user) throw new UnauthorizedError();
  c.set("user", user);
  await next();
});
