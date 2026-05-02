import { relations, sql } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  smallint,
  index,
  check,
  unique,
  primaryKey,
  serial,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

export const niche = pgTable(
  "niche",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    iconPath: text("icon_path"),
    bannerPath: text("banner_path"),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    isNsfw: boolean("is_nsfw").default(false).notNull(),
    badgeHue: integer("badge_hue"),
    postCount: integer("post_count").default(0).notNull(),
    memberCount: integer("member_count").default(0).notNull(),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index("niche_slug_idx").on(t.slug),
    index("niche_created_at_idx").on(sql`${t.createdAt} DESC`),
    check("niche_slug_format", sql`${t.slug} ~ '^[a-z0-9_]{3,21}$'`),
  ],
);

export const nicheMember = pgTable(
  "niche_member",
  {
    nicheId: text("niche_id")
      .notNull()
      .references(() => niche.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    joinedAt: timestamp("joined_at").defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.nicheId, t.userId] }),
    index("niche_member_user_idx").on(t.userId),
    check("niche_member_role", sql`${t.role} IN ('member', 'moderator', 'owner')`),
  ],
);

export const nicheBan = pgTable(
  "niche_ban",
  {
    nicheId: text("niche_id")
      .notNull()
      .references(() => niche.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bannedById: text("banned_by_id")
      .notNull()
      .references(() => user.id),
    reason: text("reason"),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.nicheId, t.userId] }),
    index("niche_ban_user_idx").on(t.userId),
  ],
);

export const post = pgTable(
  "post",
  {
    id: text("id").primaryKey(),
    nicheId: text("niche_id")
      .notNull()
      .references(() => niche.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id),
    type: text("type").notNull(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    body: text("body"),
    // No DB-level FK — avoids circular reference with post_media; enforced in app code
    thumbnailMediaId: text("thumbnail_media_id"),
    mediaWidth: integer("media_width"),
    mediaHeight: integer("media_height"),
    mediaDurationMs: integer("media_duration_ms"),
    score: integer("score").default(0).notNull(),
    upvoteCount: integer("upvote_count").default(0).notNull(),
    downvoteCount: integer("downvote_count").default(0).notNull(),
    commentCount: integer("comment_count").default(0).notNull(),
    status: text("status").default("published").notNull(),
    removedReason: text("removed_reason"),
    removedById: text("removed_by_id").references(() => user.id),
    removedAt: timestamp("removed_at"),
    pinnedAt: timestamp("pinned_at"),
    lockedAt: timestamp("locked_at"),
    editedAt: timestamp("edited_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    unique("post_niche_slug_uq").on(t.nicheId, t.slug),
    index("post_niche_created_idx")
      .on(t.nicheId, sql`${t.createdAt} DESC`)
      .where(sql`${t.status} = 'published'`),
    index("post_author_created_idx").on(t.authorId, sql`${t.createdAt} DESC`),
    index("post_score_idx")
      .on(sql`${t.score} DESC`, sql`${t.createdAt} DESC`)
      .where(sql`${t.status} = 'published'`),
    index("post_niche_score_idx")
      .on(t.nicheId, sql`${t.score} DESC`, sql`${t.createdAt} DESC`)
      .where(sql`${t.status} = 'published'`),
    check("post_type", sql`${t.type} IN ('text', 'image', 'video')`),
    check("post_status", sql`${t.status} IN ('published', 'removed', 'deleted')`),
  ],
);

export const postMedia = pgTable(
  "post_media",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => post.id, { onDelete: "cascade" }),
    variant: text("variant").notNull(),
    path: text("path").notNull(),
    width: integer("width"),
    height: integer("height"),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    durationMs: integer("duration_ms"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("post_media_post_variant_idx").on(t.postId, t.variant),
    check("post_media_variant", sql`${t.variant} IN ('original', 'thumbnail', 'medium', 'large')`),
  ],
);

export const comment = pgTable(
  "comment",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => post.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id),
    // Self-FK declared in commentRelations to avoid circular type errors
    parentCommentId: text("parent_comment_id"),
    path: text("path").notNull(),
    depth: integer("depth").default(0).notNull(),
    body: text("body").notNull(),
    score: integer("score").default(0).notNull(),
    upvoteCount: integer("upvote_count").default(0).notNull(),
    downvoteCount: integer("downvote_count").default(0).notNull(),
    status: text("status").default("published").notNull(),
    removedReason: text("removed_reason"),
    removedById: text("removed_by_id").references(() => user.id),
    removedAt: timestamp("removed_at"),
    editedAt: timestamp("edited_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("comment_post_path_idx").on(t.postId, t.path),
    index("comment_author_created_idx").on(t.authorId, sql`${t.createdAt} DESC`),
    index("comment_parent_idx").on(t.parentCommentId),
    check("comment_status", sql`${t.status} IN ('published', 'removed', 'deleted')`),
    check("comment_depth_max", sql`${t.depth} <= 8`),
  ],
);

export const vote = pgTable(
  "vote",
  {
    targetType: text("target_type").notNull(),
    // Polymorphic — no FK by design; soft integrity only (posts/comments are soft-deleted)
    targetId: text("target_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    value: smallint("value").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.targetType, t.targetId, t.userId] }),
    index("vote_user_created_idx").on(t.userId, sql`${t.createdAt} DESC`),
    check("vote_target_type", sql`${t.targetType} IN ('post', 'comment')`),
    check("vote_value", sql`${t.value} IN (-1, 1)`),
  ],
);

export const moderationAction = pgTable(
  "moderation_action",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    action: text("action").notNull(),
    nicheId: text("niche_id").references(() => niche.id, { onDelete: "set null" }),
    reason: text("reason"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("mod_action_niche_created_idx").on(t.nicheId, sql`${t.createdAt} DESC`),
    index("mod_action_target_idx").on(t.targetType, t.targetId),
    index("mod_action_actor_idx").on(t.actorId),
    index("mod_action_created_idx").on(sql`${t.createdAt} DESC`),
  ],
);

export const report = pgTable(
  "report",
  {
    id: text("id").primaryKey(),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => user.id),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    nicheId: text("niche_id").references(() => niche.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    status: text("status").default("open").notNull(),
    resolvedById: text("resolved_by_id").references(() => user.id),
    resolvedAt: timestamp("resolved_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("report_status_niche_created_idx").on(t.status, t.nicheId, sql`${t.createdAt} DESC`),
    check("report_status", sql`${t.status} IN ('open', 'resolved', 'dismissed')`),
  ],
);

// Relations

export const nicheRule = pgTable(
  "niche_rule",
  {
    id: serial("id").primaryKey(),
    nicheId: text("niche_id")
      .notNull()
      .references(() => niche.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    title: text("title").notNull(),
    body: text("body"),
  },
  (t) => [
    index("niche_rule_niche_pos_idx").on(t.nicheId, t.position),
  ],
);

export const nicheLink = pgTable(
  "niche_link",
  {
    id: serial("id").primaryKey(),
    nicheId: text("niche_id")
      .notNull()
      .references(() => niche.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    label: text("label").notNull(),
    url: text("url").notNull(),
  },
  (t) => [
    index("niche_link_niche_pos_idx").on(t.nicheId, t.position),
  ],
);

export const nicheRelated = pgTable(
  "niche_related",
  {
    nicheId: text("niche_id")
      .notNull()
      .references(() => niche.id, { onDelete: "cascade" }),
    relatedNicheId: text("related_niche_id")
      .notNull()
      .references(() => niche.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.nicheId, t.relatedNicheId] }),
    index("niche_related_niche_idx").on(t.nicheId),
  ],
);

export const nicheRelations = relations(niche, ({ one, many }) => ({
  createdBy: one(user, {
    fields: [niche.createdById],
    references: [user.id],
  }),
  members: many(nicheMember),
  bans: many(nicheBan),
  posts: many(post),
  rules: many(nicheRule),
  links: many(nicheLink),
  related: many(nicheRelated),
  moderationActions: many(moderationAction),
  reports: many(report),
}));

export const nicheRuleRelations = relations(nicheRule, ({ one }) => ({
  niche: one(niche, { fields: [nicheRule.nicheId], references: [niche.id] }),
}));

export const nicheLinkRelations = relations(nicheLink, ({ one }) => ({
  niche: one(niche, { fields: [nicheLink.nicheId], references: [niche.id] }),
}));

export const nicheRelatedRelations = relations(nicheRelated, ({ one }) => ({
  niche: one(niche, {
    fields: [nicheRelated.nicheId],
    references: [niche.id],
    relationName: "nicheRelatedFrom",
  }),
  relatedNiche: one(niche, {
    fields: [nicheRelated.relatedNicheId],
    references: [niche.id],
    relationName: "nicheRelatedTo",
  }),
}));

export const nicheMemberRelations = relations(nicheMember, ({ one }) => ({
  niche: one(niche, {
    fields: [nicheMember.nicheId],
    references: [niche.id],
  }),
  user: one(user, {
    fields: [nicheMember.userId],
    references: [user.id],
  }),
}));

export const nicheBanRelations = relations(nicheBan, ({ one }) => ({
  niche: one(niche, {
    fields: [nicheBan.nicheId],
    references: [niche.id],
  }),
  user: one(user, {
    fields: [nicheBan.userId],
    references: [user.id],
  }),
  bannedBy: one(user, {
    fields: [nicheBan.bannedById],
    references: [user.id],
    relationName: "nicheBanBannedBy",
  }),
}));

export const postRelations = relations(post, ({ one, many }) => ({
  niche: one(niche, {
    fields: [post.nicheId],
    references: [niche.id],
  }),
  author: one(user, {
    fields: [post.authorId],
    references: [user.id],
    relationName: "postAuthor",
  }),
  removedBy: one(user, {
    fields: [post.removedById],
    references: [user.id],
    relationName: "postRemovedBy",
  }),
  media: many(postMedia),
  comments: many(comment),
}));

export const postMediaRelations = relations(postMedia, ({ one }) => ({
  post: one(post, {
    fields: [postMedia.postId],
    references: [post.id],
  }),
}));

export const commentRelations = relations(comment, ({ one, many }) => ({
  post: one(post, {
    fields: [comment.postId],
    references: [post.id],
  }),
  author: one(user, {
    fields: [comment.authorId],
    references: [user.id],
    relationName: "commentAuthor",
  }),
  removedBy: one(user, {
    fields: [comment.removedById],
    references: [user.id],
    relationName: "commentRemovedBy",
  }),
  parentComment: one(comment, {
    fields: [comment.parentCommentId],
    references: [comment.id],
    relationName: "commentReplies",
  }),
  replies: many(comment, { relationName: "commentReplies" }),
}));

export const voteRelations = relations(vote, ({ one }) => ({
  user: one(user, {
    fields: [vote.userId],
    references: [user.id],
  }),
}));

export const moderationActionRelations = relations(moderationAction, ({ one }) => ({
  actor: one(user, {
    fields: [moderationAction.actorId],
    references: [user.id],
  }),
  niche: one(niche, {
    fields: [moderationAction.nicheId],
    references: [niche.id],
  }),
}));

export const reportRelations = relations(report, ({ one }) => ({
  reporter: one(user, {
    fields: [report.reporterId],
    references: [user.id],
    relationName: "reportReporter",
  }),
  resolvedBy: one(user, {
    fields: [report.resolvedById],
    references: [user.id],
    relationName: "reportResolvedBy",
  }),
  niche: one(niche, {
    fields: [report.nicheId],
    references: [niche.id],
  }),
}));
