export const qk = {
  feed: (sort: string, range: string, page: number) =>
    ["feed", sort, range, page] as const,
  nicheFeed: (slug: string, sort: string, range: string, page: number) =>
    ["niche-feed", slug, sort, range, page] as const,
  niche: (slug: string) => ["niche", slug] as const,
  niches: (q: string) => ["niches", q] as const,
  post: (id: string) => ["post", id] as const,
  comments: (postId: string, sort: string) =>
    ["comments", postId, sort] as const,
  user: (handle: string) => ["user", handle] as const,
  userPosts: (handle: string, page: number) =>
    ["user-posts", handle, page] as const,
  me: () => ["me"] as const,
  myNiches: () => ["me", "niches"] as const,
  modQueue: (slug: string, page: number) =>
    ["mod-queue", slug, page] as const,
  modBans: (slug: string, page: number) =>
    ["mod-bans", slug, page] as const,
  adminUsers: (q: string, page: number) =>
    ["admin-users", q, page] as const,
  adminNiches: (page: number) => ["admin-niches", page] as const,
  adminAudit: (page: number) => ["admin-audit", page] as const,
  nicheRules: (slug: string) => ["niche-rules", slug] as const,
  nicheLinks: (slug: string) => ["niche-links", slug] as const,
  nicheRelated: (slug: string) => ["niche-related", slug] as const,
};
