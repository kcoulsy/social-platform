import { createMiddleware } from "hono/factory";
import { env } from "@social-platform/env/server";
import { ForbiddenError } from "../lib/errors";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const originCheck = createMiddleware(async (c, next) => {
  if (SAFE_METHODS.has(c.req.method)) return next();

  const origin = c.req.header("origin");
  if (!origin) return next(); // non-browser clients (curl, server-to-server) skip

  const allowed = new Set([env.CORS_ORIGIN, env.BETTER_AUTH_URL]);
  if (!allowed.has(origin)) throw new ForbiddenError("Origin not allowed");

  return next();
});
