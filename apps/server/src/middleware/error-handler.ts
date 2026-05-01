import type { Context } from "hono";
import { ZodError } from "zod";
import { HTTPError } from "../lib/errors";

export function errorHandler(err: Error, c: Context) {
  if (err instanceof HTTPError) {
    const body: Record<string, unknown> = { message: err.message };
    if (err.details !== undefined) body.details = err.details;
    return c.json({ error: body }, err.status as never);
  }

  if (err instanceof ZodError) {
    return c.json({ error: { message: "Validation failed", details: err.issues } }, 400);
  }

  console.error(err.stack ?? err.message);
  return c.json({ error: { message: "Internal server error" } }, 500);
}
