import { useState } from "react";
import { Link } from "@tanstack/react-router";

import { relativeTime } from "@/lib/format";
import type { Comment } from "@/lib/types";
import { UserAvatar } from "../user/UserAvatar";
import { VoteButtons } from "../post/VoteButtons";
import { MarkdownBody } from "../post/PostBody";
import { CommentComposer } from "./CommentComposer";

interface Props {
  comment: Comment;
  postId: string;
  nicheSlug: string;
}

export function CommentItem({ comment: c, postId, nicheSlug }: Props) {
  const [showReply, setShowReply] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isRemoved = c.status === "removed" || c.status === "deleted";

  return (
    <div className={`border-l-2 border-border pl-3 ${c.depth > 0 ? "ml-4" : ""}`}>
      <div className="flex gap-2">
        <VoteButtons
          targetType="comment"
          targetId={c.id}
          viewerVote={c.viewerVote}
          score={c.score}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <UserAvatar imageUrl={c.author.imageUrl} name={c.author.name} size="sm" />
            <Link
              to="/u/$handle"
              params={{ handle: c.author.handle }}
              className="font-medium hover:text-foreground"
            >
              u/{c.author.handle}
            </Link>
            <span>·</span>
            <span>{relativeTime(c.createdAt)}</span>
            {c.editedAt && <span>(edited)</span>}
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="ml-auto hover:text-foreground"
            >
              {collapsed ? "[+]" : "[–]"}
            </button>
          </div>

          {!collapsed && (
            <>
              {isRemoved ? (
                <p className="mt-1 text-xs italic text-muted-foreground">[removed]</p>
              ) : (
                <div className="mt-1">
                  <MarkdownBody source={c.body} />
                </div>
              )}

              {!isRemoved && (
                <button
                  type="button"
                  onClick={() => setShowReply((v) => !v)}
                  className="mt-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  Reply
                </button>
              )}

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
                <div className="mt-2 space-y-2">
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
    </div>
  );
}
