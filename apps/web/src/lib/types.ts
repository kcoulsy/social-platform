export interface MediaVariant {
  url: string;
  width: number;
  height: number;
}

export interface FeedPost {
  id: string;
  type: "text" | "image" | "video";
  title: string;
  slug: string;
  body: string | null;
  score: number;
  upvoteCount: number;
  downvoteCount: number;
  commentCount: number;
  createdAt: string;
  editedAt: string | null;
  mediaWidth: number | null;
  mediaHeight: number | null;
  mediaDurationMs: number | null;
  niche: { id: string; slug: string; name: string; iconUrl: string | null; badgeHue?: number | null };
  author: {
    id: string;
    handle: string;
    name: string;
    imageUrl: string | null;
  };
  thumbnail: MediaVariant | null;
  medium: MediaVariant | null;
  large: MediaVariant | null;
  viewerVote: -1 | 0 | 1;
  status?: string;
  lockedAt?: string | null;
  pinnedAt?: string | null;
}

export interface PageMeta<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Comment {
  id: string;
  body: string;
  status: "published" | "removed" | "deleted";
  removedReason: string | null;
  depth: number;
  path: string;
  score: number;
  createdAt: string;
  editedAt: string | null;
  viewerVote: -1 | 0 | 1;
  author: { id: string; handle: string; name: string; imageUrl: string | null };
  children?: Comment[];
}

export interface Niche {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
  bannerUrl: string | null;
  isNsfw: boolean;
  badgeHue: number | null;
  memberCount: number;
  postCount: number;
  createdAt: string;
  viewerRole?: "owner" | "moderator" | "member" | null;
}

export interface NicheRule {
  id: number;
  position: number;
  title: string;
  body: string | null;
}

export interface NicheLink {
  id: number;
  position: number;
  label: string;
  url: string;
}

export interface NicheRelated {
  id: string;
  slug: string;
  name: string;
  memberCount: number;
  badgeHue: number | null;
}

export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  bio: string | null;
  imageUrl: string | null;
  joinedAt: string;
  counts: { posts: number; comments: number };
}
