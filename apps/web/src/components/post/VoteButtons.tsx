import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { formatScore } from "@/lib/format";

interface Props {
  targetType: "post" | "comment";
  targetId: string;
  viewerVote: -1 | 0 | 1;
  score: number;
  size?: "sm" | "md";
  orientation?: "vertical" | "horizontal";
}

type CachedPage = {
  items: Array<{ id: string; score: number; viewerVote: -1 | 0 | 1 }>;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

function patchRow(
  page: CachedPage | undefined,
  targetId: string,
  fn: (row: CachedPage["items"][number]) => CachedPage["items"][number],
): CachedPage | undefined {
  if (!page) return page;
  return { ...page, items: page.items.map((it) => (it.id === targetId ? fn(it) : it)) };
}

export function VoteButtons({
  targetType,
  targetId,
  viewerVote,
  score,
  size = "md",
  orientation = "vertical",
}: Props) {
  const qc = useQueryClient();
  const [pulse, setPulse] = useState<-1 | 0 | 1>(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const endpoint = targetType === "post" ? "/api/vote/post" : "/api/vote/comment";

  const mut = useMutation({
    mutationFn: (value: -1 | 0 | 1) =>
      api(endpoint, { method: "PUT", json: { targetId, value } }),

    onMutate: async (newValue) => {
      const snapshots = qc.getQueriesData<CachedPage>({
        predicate: (q) =>
          ["feed", "niche-feed", "comments", "post"].includes(q.queryKey[0] as string),
      });
      const delta = newValue - viewerVote;
      for (const [key, data] of snapshots) {
        qc.setQueryData(
          key,
          patchRow(data as CachedPage, targetId, (row) => ({
            ...row,
            viewerVote: newValue,
            score: row.score + delta,
          })),
        );
      }
      return { snapshots };
    },

    onError: (_err, _vars, ctx) => {
      for (const [key, data] of ctx?.snapshots ?? []) qc.setQueryData(key, data);
      toast.error("Failed to vote");
    },
  });

  const vote = (value: -1 | 0 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const next = viewerVote === value ? 0 : value;
    if (next !== 0) {
      setPulse(next);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setPulse(0), 220);
    }
    mut.mutate(next);
  };

  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const scoreSize = size === "sm" ? "text-[11px]" : "text-xs";
  const pad = size === "sm" ? "p-0.5" : "p-1";
  const wrapperClass =
    orientation === "vertical"
      ? "flex flex-col items-center gap-0"
      : "flex items-center gap-1";

  return (
    <div className={wrapperClass}>
      <button
        type="button"
        onClick={(e) => vote(1, e)}
        aria-label="Upvote"
        aria-pressed={viewerVote === 1}
        className={`group/vote ${pad} rounded-md transition-all duration-150 hover:bg-foreground/5 ${
          viewerVote === 1
            ? "text-primary drop-shadow-[0_0_6px_var(--primary)]"
            : "text-muted-foreground hover:text-foreground"
        } ${pulse === 1 ? "scale-125" : "scale-100"}`}
      >
        <ChevronUp className={iconSize} strokeWidth={viewerVote === 1 ? 2.5 : 2} />
      </button>

      <span
        className={`${scoreSize} font-semibold tabular-nums tracking-tight ${
          viewerVote === 1
            ? "text-primary"
            : viewerVote === -1
              ? "text-sky-400"
              : "text-foreground"
        }`}
      >
        {formatScore(score)}
      </span>

      <button
        type="button"
        onClick={(e) => vote(-1, e)}
        aria-label="Downvote"
        aria-pressed={viewerVote === -1}
        className={`group/vote ${pad} rounded-md transition-all duration-150 hover:bg-foreground/5 ${
          viewerVote === -1
            ? "text-sky-400 drop-shadow-[0_0_6px_oklch(0.7_0.15_230)]"
            : "text-muted-foreground hover:text-foreground"
        } ${pulse === -1 ? "scale-125" : "scale-100"}`}
      >
        <ChevronDown className={iconSize} strokeWidth={viewerVote === -1 ? 2.5 : 2} />
      </button>
    </div>
  );
}
