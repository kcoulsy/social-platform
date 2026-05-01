import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import { relativeTime } from "@/lib/format";
import type { UserProfile, FeedPost, PageMeta } from "@/lib/types";
import { UserAvatar } from "@/components/user/UserAvatar";
import { hueFromSlug } from "@/lib/niche-color";
import { EmptyState } from "@/components/empty-state";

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
    queryFn: () => api<PageMeta<FeedPost>>(`/api/users/${handle}/posts?limit=10`),
    enabled: !!user,
  });

  if (isLoading) {
    return <div className="h-48 animate-pulse bg-card/40 ring-1 ring-foreground/5" />;
  }

  if (!user) {
    return (
      <div className="py-16 text-center">
        <h2 className="text-lg font-semibold text-foreground">User not found.</h2>
        <p className="mt-2 text-xs text-muted-foreground">u/{handle} doesn't exist.</p>
      </div>
    );
  }

  const hue = hueFromSlug(user.handle);
  const style = { "--user-hue": hue } as CSSProperties & { "--user-hue": number };

  return (
    <div className="space-y-6" style={style}>
      <div className="overflow-hidden rounded-lg bg-card/30 ring-1 ring-foreground/5">
        <div
          className="relative h-32 w-full"
          style={{
            background: `linear-gradient(135deg, oklch(0.22 0.06 ${hue}) 0%, oklch(0.13 0.02 ${hue}) 60%, oklch(0.105 0 0) 100%)`,
          }}
        >
          <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-background/80 to-transparent" />
        </div>
        <div className="flex flex-wrap items-start gap-4 px-5 py-4">
          <div className="-mt-10 shrink-0">
            <UserAvatar imageUrl={user.imageUrl} name={user.name} size="xl" hueKey={user.handle} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold leading-tight tracking-tight text-foreground">
              {user.name}
            </h1>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">u/{user.handle}</p>
            {user.bio && (
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                {user.bio}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] uppercase tracking-wider text-muted-foreground">
              <span>
                <span className="text-foreground">{user.counts.posts}</span> posts
              </span>
              <span>
                <span className="text-foreground">{user.counts.comments}</span> comments
              </span>
              <span>Joined {relativeTime(user.joinedAt)}</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-3 border-b border-border/50 pb-2 text-base font-semibold text-foreground">
          Recent posts
        </h2>
        {posts?.items.length === 0 ? (
          <EmptyState title="Nothing posted yet." subtitle={`u/${user.handle} hasn't published anything.`} />
        ) : (
          <div className="divide-y divide-border/40">
            {posts?.items.map((post) => (
              <article key={post.id} className="rounded-md px-3 py-3 transition-colors hover:bg-card/40">
                <div className="mb-1 flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
                  <span className="font-medium text-foreground/80">n/{post.niche.slug}</span>
                  <span aria-hidden className="text-foreground/20">·</span>
                  <span>{relativeTime(post.createdAt)}</span>
                  <span aria-hidden className="text-foreground/20">·</span>
                  <span className="tabular-nums">{post.score} pts</span>
                  <span aria-hidden className="text-foreground/20">·</span>
                  <span>{post.commentCount} comments</span>
                </div>
                <Link
                  to="/n/$slug/comments/$postId/$postSlug"
                  params={{ slug: post.niche.slug, postId: post.id, postSlug: post.slug }}
                  className="text-sm font-medium text-foreground transition-colors hover:text-primary"
                >
                  {post.title}
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
