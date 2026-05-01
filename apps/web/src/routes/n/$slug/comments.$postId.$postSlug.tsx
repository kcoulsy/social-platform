import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";

import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { formatDuration, relativeTime } from "@/lib/format";
import { qk } from "@/lib/queries";
import type { Niche } from "@/lib/types";
import { NicheBadge } from "@/components/niche/NicheBadge";
import { VoteButtons } from "@/components/post/VoteButtons";
import { MarkdownBody } from "@/components/post/PostBody";
import { CommentComposer } from "@/components/comment/CommentComposer";
import { CommentThread } from "@/components/comment/CommentThread";
import { ModActionMenu } from "@/components/mod/ModActionMenu";
import { hueFromSlug } from "@/lib/niche-color";

export const Route = createFileRoute("/n/$slug/comments/$postId/$postSlug")({
  component: PostDetailComponent,
});

interface PostDetail {
  id: string;
  type: "text" | "image" | "video";
  title: string;
  slug: string;
  body: string | null;
  score: number;
  upvoteCount: number;
  downvoteCount: number;
  commentCount: number;
  status: string;
  lockedAt: string | null;
  pinnedAt: string | null;
  createdAt: string;
  editedAt: string | null;
  mediaWidth: number | null;
  mediaHeight: number | null;
  mediaDurationMs: number | null;
  niche: { id: string; slug: string; name: string; iconPath: string | null };
  author: { id: string; handle: string; name: string; image: string | null };
  media: Array<{
    variant: string;
    path: string;
    url?: string;
    width: number;
    height: number;
    mimeType: string;
  }>;
  viewerVote?: -1 | 0 | 1;
}

function PostDetailComponent() {
  const { slug, postId } = Route.useParams();
  const { data: session } = authClient.useSession();

  const { data: post, isLoading } = useQuery({
    queryKey: qk.post(postId),
    queryFn: () => api<PostDetail>(`/api/posts/${postId}`),
  });

  const { data: niche } = useQuery({
    queryKey: qk.niche(slug),
    queryFn: () => api<Niche>(`/api/niches/${slug}`),
  });

  if (isLoading) {
    return <div className="h-48 animate-pulse bg-card/40 ring-1 ring-foreground/5" />;
  }

  if (!post || post.status === "deleted") {
    return (
      <div className="py-16 text-center">
        <h2 className="text-lg font-semibold text-foreground">Post not found.</h2>
      </div>
    );
  }

  const isLocked = !!post.lockedAt;
  const originalMedia = post.media?.find((m) => m.variant === "original");
  const largeMedia = post.media?.find((m) => m.variant === "large");
  const thumbMedia = post.media?.find((m) => m.variant === "thumbnail");

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <div className="min-w-0 space-y-5">
        <article className="rounded-lg bg-card/30 px-4 py-4 ring-1 ring-foreground/5 sm:px-5">
          <div className="flex gap-4">
            <div className="hidden w-9 shrink-0 sm:block">
              <VoteButtons
                targetType="post"
                targetId={post.id}
                viewerVote={post.viewerVote ?? 0}
                score={post.score}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
                  <NicheBadge slug={post.niche.slug} name={post.niche.name} />
                  <Link
                    to="/u/$handle"
                    params={{ handle: post.author.handle }}
                    className="hover:text-foreground"
                  >
                    u/{post.author.handle}
                  </Link>
                  <span aria-hidden className="text-foreground/20">·</span>
                  <span>{relativeTime(post.createdAt)}</span>
                  {post.editedAt && <span className="text-muted-foreground/60">(edited)</span>}
                </div>
                <ModActionMenu
                  postId={post.id}
                  nicheSlug={slug}
                  postStatus={post.status}
                  locked={isLocked}
                  pinned={!!post.pinnedAt}
                  viewerNicheRole={niche?.viewerRole ?? null}
                />
              </div>

              <h1 className="text-xl font-bold leading-tight tracking-tight text-foreground">
                {post.title}
              </h1>

              {post.status === "removed" && (
                <div className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-xs italic text-muted-foreground ring-1 ring-destructive/30">
                  This post has been removed.
                </div>
              )}

              {post.type === "text" && post.body && post.status === "published" && (
                <div className="mt-3">
                  <MarkdownBody source={post.body} />
                </div>
              )}

              {post.type === "image" && (
                <div className="mt-3">
                  {largeMedia ? (
                    <img
                      src={largeMedia.url ?? largeMedia.path}
                      srcSet={
                        thumbMedia
                          ? `${thumbMedia.url ?? thumbMedia.path} ${thumbMedia.width}w, ${largeMedia.url ?? largeMedia.path} ${largeMedia.width}w`
                          : undefined
                      }
                      sizes="(max-width: 768px) 100vw, 800px"
                      width={largeMedia.width}
                      height={largeMedia.height}
                      alt={post.title}
                      className="max-h-[600px] w-full rounded-md bg-secondary object-contain ring-1 ring-foreground/10"
                    />
                  ) : thumbMedia ? (
                    <img
                      src={thumbMedia.url ?? thumbMedia.path}
                      alt={post.title}
                      className="max-h-[600px] w-full rounded-md bg-secondary object-contain ring-1 ring-foreground/10"
                    />
                  ) : null}
                  {post.body && (
                    <div className="mt-3">
                      <MarkdownBody source={post.body} />
                    </div>
                  )}
                </div>
              )}

              {post.type === "video" && originalMedia && (
                <div className="mt-3">
                  <video
                    controls
                    width={post.mediaWidth ?? undefined}
                    height={post.mediaHeight ?? undefined}
                    className="max-h-[600px] w-full rounded-md bg-black ring-1 ring-foreground/10"
                  >
                    <source src={originalMedia.url ?? ""} type={originalMedia.mimeType} />
                  </video>
                  {post.mediaDurationMs && (
                    <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                      Duration: {formatDuration(post.mediaDurationMs)}
                    </p>
                  )}
                  {post.body && (
                    <div className="mt-3">
                      <MarkdownBody source={post.body} />
                    </div>
                  )}
                </div>
              )}

              {/* Mobile-only vote buttons */}
              <div className="mt-4 flex items-center gap-3 border-t border-border/40 pt-3 sm:hidden">
                <VoteButtons
                  targetType="post"
                  targetId={post.id}
                  viewerVote={post.viewerVote ?? 0}
                  score={post.score}
                  size="sm"
                  orientation="horizontal"
                />
                <span className="text-[11px] text-muted-foreground">
                  {post.commentCount} comments
                </span>
              </div>

              {isLocked && (
                <div className="mt-3 flex items-center gap-2 rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-300 ring-1 ring-amber-500/30">
                  <Lock className="h-3 w-3" />
                  This post is locked.
                </div>
              )}
            </div>
          </div>
        </article>

        {session && !isLocked && (
          <CommentComposer postId={post.id} />
        )}

        <CommentThread postId={post.id} nicheSlug={slug} locked={isLocked} />
      </div>

      <aside className="hidden lg:block">
        {niche && <NicheSidebarCard niche={niche} />}
      </aside>
    </div>
  );
}

function NicheSidebarCard({ niche }: { niche: Niche }) {
  const hue = hueFromSlug(niche.slug);
  return (
    <div className="sticky top-20 overflow-hidden rounded-lg bg-card/30 ring-1 ring-foreground/5">
      <div
        className="h-16"
        style={{
          background: `linear-gradient(135deg, oklch(0.22 0.06 ${hue}) 0%, oklch(0.13 0.02 ${hue}) 60%, oklch(0.105 0 0) 100%)`,
        }}
      />
      <div className="px-4 py-4">
        <Link
          to="/n/$slug"
          params={{ slug: niche.slug }}
          className="text-base font-semibold text-foreground hover:text-primary"
        >
          {niche.name}
        </Link>
        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
          n/{niche.slug}
        </p>
        {niche.description && (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            {niche.description}
          </p>
        )}
        <div className="mt-4 flex justify-between border-t border-border/40 pt-3 text-[11px] uppercase tracking-wider text-muted-foreground">
          <div>
            <p className="text-lg font-semibold tabular-nums text-foreground">
              {niche.memberCount.toLocaleString()}
            </p>
            <p>members</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold tabular-nums text-foreground">
              {niche.postCount.toLocaleString()}
            </p>
            <p>posts</p>
          </div>
        </div>
      </div>
    </div>
  );
}
