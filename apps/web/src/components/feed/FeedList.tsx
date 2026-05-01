import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import type { FeedPost, PageMeta } from "@/lib/types";
import { PostCard } from "./PostCard";
import { SortTabs } from "./SortTabs";

interface Props {
  nicheSlug?: string;
}

export function FeedList({ nicheSlug }: Props) {
  const [sort, setSort] = useState<"new" | "top">("new");
  const [range, setRange] = useState<"day" | "week" | "month" | "all">("all");
  const [page, setPage] = useState(1);

  const key = nicheSlug
    ? qk.nicheFeed(nicheSlug, sort, range, page)
    : qk.feed(sort, range, page);

  const endpoint = nicheSlug
    ? `/api/n/${nicheSlug}/feed?sort=${sort}&range=${range}&page=${page}`
    : `/api/feed?sort=${sort}&range=${range}&page=${page}`;

  const { data, isLoading, isError } = useQuery({
    queryKey: key,
    queryFn: () => api<PageMeta<FeedPost>>(endpoint),
  });

  const handleSort = (s: "new" | "top") => {
    setSort(s);
    setPage(1);
  };
  const handleRange = (r: "day" | "week" | "month" | "all") => {
    setRange(r);
    setPage(1);
  };

  return (
    <div className="space-y-3">
      <SortTabs sort={sort} range={range} onSort={handleSort} onRange={handleRange} />

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg border bg-muted" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load feed
        </div>
      )}

      {data && (
        <>
          <div className="space-y-2">
            {data.items.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">No posts yet</p>
            )}
            {data.items.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded border px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-muted-foreground">
                {page} / {data.totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                disabled={page === data.totalPages}
                className="rounded border px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
