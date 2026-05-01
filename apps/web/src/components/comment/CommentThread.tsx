import { useQuery } from "@tanstack/react-query";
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
      // parent is the last segment of the path before this id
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
      api<PageMeta<Comment>>(`/api/posts/${postId}/comments?sort=${sort}&limit=200`),
  });

  const tree = data ? buildTree(data.items) : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Comments ({data?.total ?? 0})</h2>
        <div className="flex rounded-md border text-sm">
          {(["new", "top"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSort(s)}
              className={`px-3 py-1 capitalize first:rounded-l-md last:rounded-r-md ${
                sort === s
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {locked && (
        <div className="rounded-md border border-yellow-500/50 bg-yellow-500/10 px-3 py-2 text-sm text-yellow-400">
          This post is locked. New comments are disabled.
        </div>
      )}

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded border bg-muted" />
          ))}
        </div>
      )}

      <div className="space-y-3">
        {tree.map((c) => (
          <CommentItem key={c.id} comment={c} postId={postId} nicheSlug={nicheSlug} />
        ))}
      </div>
    </div>
  );
}
