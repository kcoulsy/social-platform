import { Hono } from "hono";
import { z } from "zod";
import { aliasedTable } from "drizzle-orm";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@social-platform/db";
import { niche, post, postMedia, user, vote } from "@social-platform/db/schema";
import { NotFoundError } from "../lib/errors";
import { pageSchema, totalCount, buildPageMeta } from "../lib/pagination";
import { getSessionUser } from "../lib/auth-helpers";
import { storage } from "../services/storage";

const sortSchema = z.enum(["new", "top"]).default("new");
const rangeSchema = z.enum(["day", "week", "month", "all"]).default("all");

function rangeCutoff(range: z.infer<typeof rangeSchema>): Date | null {
  const now = Date.now();
  switch (range) {
    case "day":   return new Date(now - 24 * 3600 * 1000);
    case "week":  return new Date(now - 7  * 24 * 3600 * 1000);
    case "month": return new Date(now - 30 * 24 * 3600 * 1000);
    case "all":   return null;
  }
}

async function buildFeedQuery({
  nicheSlug,
  sort,
  range,
  page,
  limit,
  viewerId,
}: {
  nicheSlug?: string;
  sort: "new" | "top";
  range: "day" | "week" | "month" | "all";
  page: number;
  limit: number;
  viewerId: string | null;
}) {
  const cutoff = rangeCutoff(range);
  const conditions = [eq(post.status, "published"), isNull(niche.deletedAt)];
  if (nicheSlug) conditions.push(eq(niche.slug, nicheSlug));
  if (sort === "top" && cutoff) conditions.push(gt(post.createdAt, cutoff));

  const orderBy = sort === "top"
    ? sql`${post.score} DESC, ${post.createdAt} DESC`
    : sql`${post.createdAt} DESC`;

  const thumb  = aliasedTable(postMedia, "thumb");
  const medium = aliasedTable(postMedia, "medium_v");
  const large  = aliasedTable(postMedia, "large_v");

  const v = aliasedTable(vote, "viewer_vote_row");

  const baseRows = await db
    .select({
      id: post.id,
      type: post.type,
      title: post.title,
      slug: post.slug,
      body: post.body,
      score: post.score,
      upvoteCount: post.upvoteCount,
      downvoteCount: post.downvoteCount,
      commentCount: post.commentCount,
      createdAt: post.createdAt,
      editedAt: post.editedAt,
      mediaWidth: post.mediaWidth,
      mediaHeight: post.mediaHeight,
      mediaDurationMs: post.mediaDurationMs,
      nicheId: niche.id,
      nicheSlug: niche.slug,
      nicheName: niche.name,
      nicheIconPath: niche.iconPath,
      nicheBadgeHue: niche.badgeHue,
      authorId: user.id,
      authorHandle: user.handle,
      authorName: user.name,
      authorImage: user.image,
      thumbPath:   thumb.path,    thumbWidth:   thumb.width,    thumbHeight:   thumb.height,
      mediumPath:  medium.path,   mediumWidth:  medium.width,   mediumHeight:  medium.height,
      largePath:   large.path,    largeWidth:   large.width,    largeHeight:   large.height,
      viewerVote: sql<number>`COALESCE(${v.value}, 0)`.as("viewer_vote"),
      total: totalCount,
    })
    .from(post)
    .innerJoin(niche, eq(niche.id, post.nicheId))
    .innerJoin(user, eq(user.id, post.authorId))
    .leftJoin(thumb,  and(eq(thumb.postId,  post.id), eq(thumb.variant,  "thumbnail")))
    .leftJoin(medium, and(eq(medium.postId, post.id), eq(medium.variant, "medium")))
    .leftJoin(large,  and(eq(large.postId,  post.id), eq(large.variant,  "large")))
    .leftJoin(v, viewerId
      ? and(eq(v.targetType, "post"), eq(v.targetId, post.id), eq(v.userId, viewerId))
      : sql`FALSE`)
    .where(and(...conditions))
    .orderBy(orderBy)
    .limit(limit)
    .offset((page - 1) * limit);

  return baseRows.map(r => ({
    id: r.id, type: r.type, title: r.title, slug: r.slug, body: r.body,
    score: r.score, upvoteCount: r.upvoteCount, downvoteCount: r.downvoteCount,
    commentCount: r.commentCount, createdAt: r.createdAt, editedAt: r.editedAt,
    mediaWidth: r.mediaWidth, mediaHeight: r.mediaHeight, mediaDurationMs: r.mediaDurationMs,
    niche: {
      id: r.nicheId, slug: r.nicheSlug, name: r.nicheName,
      iconUrl: r.nicheIconPath ? storage.urlFor(r.nicheIconPath) : null,
      badgeHue: r.nicheBadgeHue,
    },
    author: {
      id: r.authorId, handle: r.authorHandle, name: r.authorName,
      imageUrl: r.authorImage,
    },
    thumbnail: r.thumbPath  ? { url: storage.urlFor(r.thumbPath),  width: r.thumbWidth!,  height: r.thumbHeight!  } : null,
    medium:    r.mediumPath ? { url: storage.urlFor(r.mediumPath), width: r.mediumWidth!, height: r.mediumHeight! } : null,
    large:     r.largePath  ? { url: storage.urlFor(r.largePath),  width: r.largeWidth!,  height: r.largeHeight!  } : null,
    viewerVote: r.viewerVote,
    total: r.total,
  }));
}

export const feedRoutes = new Hono()
  .get("/", async (c) => {
    const sort = sortSchema.parse(c.req.query("sort") ?? "new");
    const range = rangeSchema.parse(c.req.query("range") ?? "all");
    const { page, limit } = pageSchema.parse({ page: c.req.query("page"), limit: c.req.query("limit") });
    const viewer = await getSessionUser(c);
    const rows = await buildFeedQuery({ sort, range, page, limit, viewerId: viewer?.id ?? null });
    return c.json(buildPageMeta(rows, { page, limit }));
  });

export const nicheFeedRoutes = new Hono()
  .get("/:slug/feed", async (c) => {
    const slug = c.req.param("slug").toLowerCase();
    const exists = await db.query.niche.findFirst({
      where: and(eq(niche.slug, slug), isNull(niche.deletedAt)),
      columns: { id: true },
    });
    if (!exists) throw new NotFoundError("Niche not found");
    const sort = sortSchema.parse(c.req.query("sort") ?? "new");
    const range = rangeSchema.parse(c.req.query("range") ?? "all");
    const { page, limit } = pageSchema.parse({ page: c.req.query("page"), limit: c.req.query("limit") });
    const viewer = await getSessionUser(c);
    const rows = await buildFeedQuery({ nicheSlug: slug, sort, range, page, limit, viewerId: viewer?.id ?? null });
    return c.json(buildPageMeta(rows, { page, limit }));
  });
