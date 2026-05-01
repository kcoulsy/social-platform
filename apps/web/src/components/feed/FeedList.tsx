import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import type { FeedPost, PageMeta } from "@/lib/types";
import { EmptyState } from "../empty-state";
import { PostCard, PostCardSkeleton } from "./PostCard";
import { type FeedView, SortTabs } from "./SortTabs";

interface Props {
  nicheSlug?: string;
}

const VIEW_STORAGE_KEY = "feed-view";

export function FeedList({ nicheSlug }: Props) {
  const [sort, setSort] = useState<"new" | "top">("new");
  const [range, setRange] = useState<"day" | "week" | "month" | "all">("all");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<FeedView>("list");

  useEffect(() => {
    const stored = localStorage.getItem(VIEW_STORAGE_KEY);
    if (stored === "list" || stored === "card") setView(stored);
  }, []);

  const handleView = (v: FeedView) => {
    setView(v);
    localStorage.setItem(VIEW_STORAGE_KEY, v);
  };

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
    <div>
      <SortTabs
        sort={sort}
        range={range}
        view={view}
        onSort={handleSort}
        onRange={handleRange}
        onView={handleView}
      />

      {isLoading && (
        <div className="mt-3 space-y-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <PostCardSkeleton key={i} />
          ))}
        </div>
      )}

      {isError && (
        <div className="mt-3 rounded-md bg-destructive/10 px-4 py-3 text-xs text-destructive ring-1 ring-destructive/30">
          Failed to load feed.
        </div>
      )}

      {data && (
        <>
          {data.items.length === 0 ? (
            <EmptyState
              title="Nothing here yet."
              subtitle={
                nicheSlug
                  ? `Be the first to post in n/${nicheSlug}.`
                  : "Join a community or create your own to start your feed."
              }
            />
          ) : (
            <div className="mt-3 space-y-1.5">
              {data.items.map((post) => (
                <PostCard key={post.id} post={post} variant={view} />
              ))}
            </div>
          )}

          {data.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-muted-foreground ring-1 ring-foreground/10 transition-colors hover:bg-foreground/5 hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              >
                <ChevronLeft className="h-3 w-3" /> Prev
              </button>
              <span className="px-2 font-mono text-muted-foreground">
                {page} / {data.totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                disabled={page === data.totalPages}
                className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-muted-foreground ring-1 ring-foreground/10 transition-colors hover:bg-foreground/5 hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              >
                Next <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
