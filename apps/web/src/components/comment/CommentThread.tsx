import { useQuery } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { useState } from "react";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import type { Comment, PageMeta } from "@/lib/types";
import { CommentItem } from "./CommentItem";

interface Props {
  postId: string;
  nicheSlug: string;
  locked?: boolean;
}

function buildTree(flat: Comment[]): Comment[] {
  const map = new Map<string, Comment & { children: Comment[] }>();
  const roots: (Comment & { children: Comment[] })[] = [];

  for (const c of flat) {
    map.set(c.id, { ...c, children: [] });
  }

  for (const c of flat) {
    const node = map.get(c.id)!;
    if (c.depth === 0) {
      roots.push(node);
    } else {
      const parts = c.path.split(".");
      const parentId = parts[parts.length - 2];
      if (parentId && map.has(parentId)) {
        map.get(parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }
  }

  return roots;
}

export function CommentThread({ postId, nicheSlug, locked }: Props) {
  const [sort, setSort] = useState<"new" | "top">("new");

  const { data, isLoading } = useQuery({
    queryKey: qk.comments(postId, sort),
    queryFn: () =>
      api<PageMeta<Comment>>(`/api/posts/${postId}/comments?sort=${sort}&limit=50`),
  });

  const tree = data ? buildTree(data.items) : [];

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between border-b border-border/50 pb-2">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          {data?.total ?? 0} {data?.total === 1 ? "comment" : "comments"}
        </h2>
        <div className="flex">
          {(["new", "top"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSort(s)}
              className={`relative px-3 py-1 text-xs font-medium capitalize transition-colors ${
                sort === s
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {s}
              {sort === s && (
                <span
                  aria-hidden
                  className="absolute inset-x-0 -bottom-2 h-px bg-primary shadow-[0_0_8px_var(--primary)]"
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {locked && (
        <div className="flex items-center gap-2 rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-300 ring-1 ring-amber-500/30">
          <Lock className="h-3 w-3" />
          This post is locked. New comments are disabled.
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse bg-foreground/5" />
          ))}
        </div>
      )}

      {!isLoading && tree.length === 0 && (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No comments yet. Start the conversation.
        </p>
      )}

      <div className="space-y-4">
        {tree.map((c) => (
          <CommentItem key={c.id} comment={c} postId={postId} nicheSlug={nicheSlug} />
        ))}
      </div>
    </div>
  );
}
