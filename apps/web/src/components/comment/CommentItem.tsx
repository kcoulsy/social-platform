import { useState } from "react";
import { Link } from "@tanstack/react-router";

import { relativeTime } from "@/lib/format";
import type { Comment } from "@/lib/types";
import { VoteButtons } from "../post/VoteButtons";
import { MarkdownBody } from "../post/PostBody";
import { CommentComposer } from "./CommentComposer";

interface Props {
  comment: Comment;
  postId: string;
  nicheSlug: string;
}

const MAX_VISIBLE_DEPTH = 8;

function depthHue(depth: number): number {
  return ((depth % 6) * 35 + 280) % 360;
}

export function CommentItem({ comment: c, postId, nicheSlug }: Props) {
  const [showReply, setShowReply] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isRemoved = c.status === "removed" || c.status === "deleted";
  const isOver = c.depth >= MAX_VISIBLE_DEPTH;

  if (isOver) {
    return (
      <Link
        to="/n/$slug/comments/$postId/$postSlug"
        params={{ slug: nicheSlug, postId, postSlug: "_" }}
        className="block py-1.5 pl-3 text-[11px] text-primary/80 hover:text-primary"
      >
        Continue thread →
      </Link>
    );
  }

  const hue = depthHue(c.depth);
  const lineColor = `oklch(0.32 0.04 ${hue})`;

  return (
    <div className="relative">
      {/* Click-to-collapse on the depth line itself */}
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        aria-label={collapsed ? "Expand thread" : "Collapse thread"}
        className="absolute left-0 top-0 z-10 h-full w-3 cursor-pointer transition-colors hover:bg-foreground/5"
      >
        <span
          aria-hidden
          className="absolute left-0 top-0 h-full w-px transition-colors group-hover:bg-foreground/40"
          style={{ backgroundColor: lineColor }}
        />
      </button>

      <div className="pl-4">
        <div className="flex items-baseline gap-2 text-[11px] text-muted-foreground">
          <Link
            to="/u/$handle"
            params={{ handle: c.author.handle }}
            className="font-medium text-foreground/90 hover:text-primary"
          >
            u/{c.author.handle}
          </Link>
          <span aria-hidden className="text-foreground/20">·</span>
          <span>{relativeTime(c.createdAt)}</span>
          {c.editedAt && <span className="text-muted-foreground/60">(edited)</span>}
          {collapsed && (
            <span className="text-muted-foreground/60">— collapsed</span>
          )}
        </div>

        {!collapsed && (
          <>
            {isRemoved ? (
              <p className="mt-1 text-xs italic text-muted-foreground">[removed]</p>
            ) : (
              <div className="mt-1 text-sm leading-relaxed">
                <MarkdownBody source={c.body} />
              </div>
            )}

            <div className="mt-1.5 flex items-center gap-3">
              <VoteButtons
                targetType="comment"
                targetId={c.id}
                viewerVote={c.viewerVote}
                score={c.score}
                size="sm"
                orientation="horizontal"
              />
              {!isRemoved && (
                <button
                  type="button"
                  onClick={() => setShowReply((v) => !v)}
                  className="text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showReply ? "Cancel" : "Reply"}
                </button>
              )}
            </div>

            {showReply && (
              <div className="mt-2">
                <CommentComposer
                  postId={postId}
                  parentCommentId={c.id}
                  onDone={() => setShowReply(false)}
                  placeholder="Write a reply…"
                />
              </div>
            )}

            {c.children && c.children.length > 0 && (
              <div className="mt-3 space-y-3">
                {c.children.map((child) => (
                  <CommentItem
                    key={child.id}
                    comment={child}
                    postId={postId}
                    nicheSlug={nicheSlug}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
