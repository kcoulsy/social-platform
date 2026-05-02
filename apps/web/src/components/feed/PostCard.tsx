import { Link } from "@tanstack/react-router";
import { MessageSquare, Play } from "lucide-react";

import { relativeTime } from "@/lib/format";
import type { FeedPost } from "@/lib/types";
import { NicheBadge } from "../niche/NicheBadge";
import { VoteButtons } from "../post/VoteButtons";

interface Props {
  post: FeedPost;
  variant?: "list" | "card";
}

export function PostCard({ post, variant = "list" }: Props) {
  if (variant === "card") {
    return <PostCardLarge post={post} />;
  }
  return <PostCardList post={post} />;
}

function PostCardList({ post }: { post: FeedPost }) {
  const postUrl = `/n/${post.niche.slug}/comments/${post.id}/${post.slug}`;
  const hasMedia = post.type === "image" && post.thumbnail;
  const hasVideo = post.type === "video";

  return (
    <article className="group relative flex gap-3 rounded-md bg-card/40 px-3 py-3 ring-1 ring-foreground/5 transition-[box-shadow,background] duration-200 hover:bg-card/70 hover:ring-foreground/15">
      <div className="flex w-9 shrink-0 justify-center pt-0.5">
        <VoteButtons
          targetType="post"
          targetId={post.id}
          viewerVote={post.viewerVote}
          score={post.score}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
          <NicheBadge slug={post.niche.slug} name={post.niche.name} badgeHue={post.niche.badgeHue} />
          <Link
            to="/u/$handle"
            params={{ handle: post.author.handle }}
            className="hover:text-foreground"
            onClick={(e) => e.stopPropagation()}
          >
            u/{post.author.handle}
          </Link>
          <span aria-hidden className="text-foreground/20">·</span>
          <span>{relativeTime(post.createdAt)}</span>
          {post.pinnedAt && (
            <span className="text-primary/80">· pinned</span>
          )}
          {post.lockedAt && (
            <span className="text-amber-400/80">· locked</span>
          )}
        </div>

        <Link to={postUrl} className="min-w-0">
          <h2 className="line-clamp-2 text-[15px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
            {post.title}
          </h2>
        </Link>

        {post.body && post.type === "text" && (
          <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground/90">
            {post.body}
          </p>
        )}

        <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
          <Link
            to={postUrl}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
          >
            <MessageSquare className="h-3 w-3" />
            <span>{post.commentCount}</span>
            <span className="text-muted-foreground/60">comments</span>
          </Link>
        </div>
      </div>

      {(hasMedia || hasVideo) && (
        <Link
          to={postUrl}
          className="relative hidden h-20 w-28 shrink-0 self-start overflow-hidden rounded-md bg-secondary ring-1 ring-foreground/10 sm:block"
        >
          {hasMedia && post.thumbnail && (
            <img
              src={post.thumbnail.url}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}
          {hasVideo && (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-secondary to-card">
              <Play className="h-5 w-5 fill-foreground text-foreground" />
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-primary/0 transition-colors duration-300 group-hover:bg-primary/10" />
        </Link>
      )}
    </article>
  );
}

function PostCardLarge({ post }: { post: FeedPost }) {
  const postUrl = `/n/${post.niche.slug}/comments/${post.id}/${post.slug}`;
  const image = post.large ?? post.medium ?? post.thumbnail;
  const hasImage = post.type === "image" && image;
  const hasVideo = post.type === "video";
  const aspectRatio =
    post.mediaWidth && post.mediaHeight
      ? `${post.mediaWidth} / ${post.mediaHeight}`
      : "16 / 9";

  return (
    <article className="group relative flex gap-3 rounded-md bg-card/40 px-3 py-3 ring-1 ring-foreground/5 transition-[box-shadow,background] duration-200 hover:bg-card/70 hover:ring-foreground/15">
      <div className="flex w-9 shrink-0 justify-center pt-0.5">
        <VoteButtons
          targetType="post"
          targetId={post.id}
          viewerVote={post.viewerVote}
          score={post.score}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
          <NicheBadge slug={post.niche.slug} name={post.niche.name} badgeHue={post.niche.badgeHue} />
          <Link
            to="/u/$handle"
            params={{ handle: post.author.handle }}
            className="hover:text-foreground"
            onClick={(e) => e.stopPropagation()}
          >
            u/{post.author.handle}
          </Link>
          <span aria-hidden className="text-foreground/20">·</span>
          <span>{relativeTime(post.createdAt)}</span>
          {post.pinnedAt && <span className="text-primary/80">· pinned</span>}
          {post.lockedAt && <span className="text-amber-400/80">· locked</span>}
        </div>

        <Link to={postUrl} className="min-w-0">
          <h2 className="line-clamp-2 text-[15px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
            {post.title}
          </h2>
        </Link>

        {post.body && post.type === "text" && (
          <p className="mt-1.5 line-clamp-3 text-xs text-muted-foreground/90">
            {post.body}
          </p>
        )}

        {(hasImage || hasVideo) && (
          <Link
            to={postUrl}
            className="relative mt-2.5 block w-full overflow-hidden rounded-md bg-secondary ring-1 ring-foreground/10"
            style={{ aspectRatio }}
          >
            {hasImage && image && (
              <img
                src={image.url}
                alt=""
                loading="lazy"
                className="h-full w-full object-contain"
              />
            )}
            {hasVideo && (
              <>
                {post.thumbnail ? (
                  <img
                    src={post.thumbnail.url}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-secondary to-card" />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-black/60 ring-1 ring-white/20 backdrop-blur-sm">
                    <Play className="h-6 w-6 fill-white text-white" />
                  </div>
                </div>
              </>
            )}
            <div className="pointer-events-none absolute inset-0 bg-primary/0 transition-colors duration-300 group-hover:bg-primary/10" />
          </Link>
        )}

        <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
          <Link
            to={postUrl}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
          >
            <MessageSquare className="h-3 w-3" />
            <span>{post.commentCount}</span>
            <span className="text-muted-foreground/60">comments</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="flex gap-3 rounded-md bg-card/40 px-3 py-3 ring-1 ring-foreground/5">
      <div className="flex w-9 flex-col items-center gap-1.5">
        <div className="h-4 w-4 bg-foreground/5" />
        <div className="h-2 w-5 bg-foreground/5" />
        <div className="h-4 w-4 bg-foreground/5" />
      </div>
      <div className="flex-1 space-y-2">
        <div className="h-2 w-40 bg-foreground/5" />
        <div className="h-3 w-3/4 bg-foreground/10" />
        <div className="h-2 w-1/2 bg-foreground/5" />
      </div>
    </div>
  );
}
