import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { formatDuration, relativeTime } from "@/lib/format";
import { qk } from "@/lib/queries";
import { NicheBadge } from "@/components/niche/NicheBadge";
import { UserAvatar } from "@/components/user/UserAvatar";
import { VoteButtons } from "@/components/post/VoteButtons";
import { MarkdownBody } from "@/components/post/PostBody";
import { CommentComposer } from "@/components/comment/CommentComposer";
import { CommentThread } from "@/components/comment/CommentThread";
import { ModActionMenu } from "@/components/mod/ModActionMenu";

export const Route = createFileRoute(
  "/n/$slug/comments/$postId/$postSlug",
)({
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

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-4">
        <div className="h-48 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (!post || post.status === "deleted") {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-8 text-center text-muted-foreground">
        Post not found
      </div>
    );
  }

  const isLocked = !!post.lockedAt;
  const originalMedia = post.media?.find((m) => m.variant === "original");
  const largeMedia = post.media?.find((m) => m.variant === "large");
  const thumbMedia = post.media?.find((m) => m.variant === "thumbnail");

  return (
    <div className="container mx-auto max-w-3xl px-4 py-4 space-y-4">
      <div className="rounded-lg border bg-card p-4">
        <div className="flex gap-3">
          <VoteButtons
            targetType="post"
            targetId={post.id}
            viewerVote={post.viewerVote ?? 0}
            score={post.score}
          />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <NicheBadge
                  slug={post.niche.slug}
                  name={post.niche.name}
                  iconUrl={null}
                />
                <span>·</span>
                <UserAvatar imageUrl={post.author.image} name={post.author.name} size="sm" />
                <Link
                  to="/u/$handle"
                  params={{ handle: post.author.handle }}
                  className="hover:text-foreground"
                >
                  u/{post.author.handle}
                </Link>
                <span>·</span>
                <span>{relativeTime(post.createdAt)}</span>
                {post.editedAt && <span>(edited)</span>}
              </div>
              <ModActionMenu
                postId={post.id}
                nicheSlug={slug}
                postStatus={post.status}
                locked={isLocked}
                pinned={!!post.pinnedAt}
              />
            </div>

            <h1 className="text-lg font-semibold leading-snug">{post.title}</h1>

            {post.status === "removed" && (
              <div className="mt-2 rounded border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-muted-foreground">
                [removed]
              </div>
            )}

            {post.type === "text" && post.body && post.status === "published" && (
              <div className="mt-2">
                <MarkdownBody source={post.body} />
              </div>
            )}

            {post.type === "image" && (
              <div className="mt-2">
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
                    className="max-h-[600px] w-full rounded object-contain"
                  />
                ) : thumbMedia ? (
                  <img
                    src={thumbMedia.url ?? thumbMedia.path}
                    alt={post.title}
                    className="max-h-[600px] w-full rounded object-contain"
                  />
                ) : null}
                {post.body && (
                  <div className="mt-2">
                    <MarkdownBody source={post.body} />
                  </div>
                )}
              </div>
            )}

            {post.type === "video" && originalMedia && (
              <div className="mt-2">
                <video
                  controls
                  width={post.mediaWidth ?? undefined}
                  height={post.mediaHeight ?? undefined}
                  className="max-h-[600px] w-full rounded"
                >
                  <source src={originalMedia.url ?? ""} type={originalMedia.mimeType} />
                </video>
                {post.mediaDurationMs && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Duration: {formatDuration(post.mediaDurationMs)}
                  </p>
                )}
                {post.body && (
                  <div className="mt-2">
                    <MarkdownBody source={post.body} />
                  </div>
                )}
              </div>
            )}

            {isLocked && (
              <div className="mt-2 rounded border border-yellow-500/50 bg-yellow-500/10 px-3 py-2 text-sm text-yellow-400">
                This post is locked
              </div>
            )}
          </div>
        </div>
      </div>

      {session && !isLocked && (
        <div className="rounded-lg border bg-card p-4">
          <CommentComposer postId={post.id} />
        </div>
      )}

      <CommentThread postId={post.id} nicheSlug={slug} locked={isLocked} />
    </div>
  );
}
