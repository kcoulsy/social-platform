import { auth } from "@social-platform/auth";
import { env } from "@social-platform/env/server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import mime from "mime-types";
import { errorHandler } from "./middleware/error-handler";
import { originCheck } from "./middleware/origin-check";
import { adminRoutes } from "./routes/admin";
import { commentRoutes } from "./routes/comment";
import { feedRoutes, nicheFeedRoutes } from "./routes/feed";
import { moderationRoutes } from "./routes/moderation";
import { nicheRoutes } from "./routes/niches";
import { postRoutes } from "./routes/posts";
import { reportRoutes } from "./routes/report";
import { profileRoutes } from "./routes/profile";
import { uploadRoutes } from "./routes/upload";
import { voteRoutes } from "./routes/vote";
import { storage } from "./services/storage";

const app = new Hono();

app.use(logger());
app.use(
  "/*",
  cors({
    origin: env.CORS_ORIGIN,
    allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

// CSRF defense for state-mutating routes. Better-Auth uses cookies; SameSite alone
// isn't enough across origins. Origin check on POST/PUT/PATCH/DELETE catches the rest.
app.use("/*", originCheck);

app.onError(errorHandler);

app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

// Local-driver media route. R2 serves directly via R2_PUBLIC_URL.
if (env.STORAGE_DRIVER === "local") {
  app.get("/media/*", async (c) => {
    const path = c.req.path.replace(/^\/media\//, "");
    const file = await storage.stream(path);
    if (!file) return c.notFound();
    const ext = path.split(".").pop() ?? "";
    const contentType = file.mimeType || mime.lookup(ext) || "application/octet-stream";
    return new Response(file.stream, {
      headers: {
        "content-type": contentType,
        "content-length": String(file.size),
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  });
}

app.route("/api", commentRoutes);
app.route("/api", moderationRoutes);
app.route("/api/admin", adminRoutes);
app.route("/api/feed", feedRoutes);
app.route("/api/n", nicheFeedRoutes);
app.route("/api/niches", nicheRoutes);
app.route("/api/posts", postRoutes);
app.route("/api/reports", reportRoutes);
app.route("/api", profileRoutes);
app.route("/api/upload", uploadRoutes);
app.route("/api/vote", voteRoutes);

app.get("/", (c) => c.text("OK"));

export default app;
