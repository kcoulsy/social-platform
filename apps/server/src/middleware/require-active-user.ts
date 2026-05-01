import { createMiddleware } from "hono/factory";
import { ForbiddenError } from "../lib/errors";
import type { SessionUser } from "../lib/auth-helpers";

export const requireActiveUser = createMiddleware<{ Variables: { user: SessionUser } }>(async (c, next) => {
  const user = c.get("user");
  if ((user as unknown as { bannedAt?: Date | null }).bannedAt) {
    throw new ForbiddenError("Your account has been banned");
  }
  const suspendedUntil = (user as unknown as { suspendedUntil?: Date | null }).suspendedUntil;
  if (suspendedUntil && suspendedUntil > new Date()) {
    throw new ForbiddenError("Your account is suspended");
  }
  return next();
});
