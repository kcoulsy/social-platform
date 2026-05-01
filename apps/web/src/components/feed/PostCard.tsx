import { Link } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";

import { relativeTime } from "@/lib/format";
import type { FeedPost } from "@/lib/types";
import { NicheBadge } from "../niche/NicheBadge";
import { UserAvatar } from "../user/UserAvatar";
import { VoteButtons } from "../post/VoteButtons";

interface Props {
  post: FeedPost;
}

export function PostCard({ post }: Props) {
  const postUrl = `/n/${post.niche.slug}/comments/${post.id}/${post.slug}`;

  return (
    <div className="flex gap-3 rounded-lg border bg-card p-3 hover:border-border/80">
      <VoteButtons
        targetType="post"
        targetId={post.id}
        viewerVote={post.viewerVote}
        score={post.score}
      />

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          <NicheBadge
            slug={post.niche.slug}
            name={post.niche.name}
            iconUrl={post.niche.iconUrl}
          />
          <span>·</span>
          <UserAvatar imageUrl={post.author.imageUrl} name={post.author.name} size="sm" />
          <Link
            to="/u/$handle"
            params={{ handle: post.author.handle }}
            className="hover:text-foreground"
            onClick={(e) => e.stopPropagation()}
          >
            u/{post.author.handle}
          </Link>
          <span>·</span>
          <span>{relativeTime(post.createdAt)}</span>
        </div>

        <Link to={postUrl}>
          <h2 className="text-sm font-medium leading-snug hover:text-primary">
            {post.title}
          </h2>
        </Link>

        {post.type === "image" && post.thumbnail && (
          <Link to={postUrl} className="mt-2 block">
            <img
              src={post.thumbnail.url}
              srcSet={[
                post.thumbnail && `${post.thumbnail.url} ${post.thumbnail.width}w`,
                post.medium && `${post.medium.url} ${post.medium.width}w`,
                post.large && `${post.large.url} ${post.large.width}w`,
              ]
                .filter(Boolean)
                .join(", ")}
              sizes="(max-width: 768px) 100vw, 800px"
              width={post.thumbnail.width}
              height={post.thumbnail.height}
              loading="lazy"
              alt={post.title}
              className="max-h-80 w-full rounded object-cover"
            />
          </Link>
        )}

        {post.type === "video" && (
          <div className="mt-2 text-xs text-muted-foreground">[video]</div>
        )}

        <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
          <Link to={postUrl} className="flex items-center gap-1 hover:text-foreground">
            <MessageSquare className="h-3.5 w-3.5" />
            {post.commentCount} comments
          </Link>
        </div>
      </div>
    </div>
  );
}
