import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import { relativeTime } from "@/lib/format";
import type { UserProfile, FeedPost, PageMeta } from "@/lib/types";
import { UserAvatar } from "@/components/user/UserAvatar";

export const Route = createFileRoute("/u/$handle/")({
  component: ProfileComponent,
});

function ProfileComponent() {
  const { handle } = Route.useParams();

  const { data: user, isLoading } = useQuery({
    queryKey: qk.user(handle),
    queryFn: () => api<UserProfile>(`/api/users/${handle}`),
  });

  const { data: posts } = useQuery({
    queryKey: qk.userPosts(handle, 1),
    queryFn: () =>
      api<PageMeta<FeedPost>>(`/api/users/${handle}/posts?limit=10`),
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-4">
        <div className="h-32 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-8 text-center text-muted-foreground">
        User not found
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-4 space-y-4">
      <div className="rounded-lg border bg-card p-6">
        <div className="flex items-start gap-4">
          <UserAvatar imageUrl={user.imageUrl} name={user.name} size="lg" />
          <div>
            <h1 className="text-xl font-bold">{user.name}</h1>
            <p className="text-sm text-muted-foreground">u/{user.handle}</p>
            {user.bio && <p className="mt-2 text-sm">{user.bio}</p>}
            <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
              <span>{user.counts.posts} posts</span>
              <span>{user.counts.comments} comments</span>
              <span>Joined {relativeTime(user.joinedAt)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="font-semibold">Recent Posts</h2>
        {posts?.items.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">No posts yet</p>
        )}
        {posts?.items.map((post) => (
          <div key={post.id} className="rounded-lg border bg-card px-4 py-3">
            <div className="mb-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground/80">n/{post.niche.slug}</span>
              <span>·</span>
              <span>{relativeTime(post.createdAt)}</span>
              <span>·</span>
              <span>{post.score} pts · {post.commentCount} comments</span>
            </div>
            <Link
              to="/n/$slug/comments/$postId/$postSlug"
              params={{ slug: post.niche.slug, postId: post.id, postSlug: post.slug }}
              className="text-sm font-medium hover:text-primary"
            >
              {post.title}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
