import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { formatScore } from "@/lib/format";

interface Props {
  targetType: "post" | "comment";
  targetId: string;
  viewerVote: -1 | 0 | 1;
  score: number;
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

export function VoteButtons({ targetType, targetId, viewerVote, score }: Props) {
  const qc = useQueryClient();

  const endpoint = targetType === "post" ? "/api/vote/post" : "/api/vote/comment";

  const mut = useMutation({
    mutationFn: (value: -1 | 0 | 1) =>
      api(endpoint, { method: "PUT", json: { targetId, value } }),

    onMutate: async (newValue) => {
      const snapshots = qc.getQueriesData<CachedPage>({
        predicate: (q) =>
          ["feed", "niche-feed", "comments", "post"].includes(
            q.queryKey[0] as string,
          ),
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

  const vote = (value: -1 | 0 | 1) => {
    const next = viewerVote === value ? 0 : value;
    mut.mutate(next);
  };

  return (
    <div className="flex flex-col items-center gap-0.5">
      <button
        type="button"
        onClick={() => vote(1)}
        className={`rounded p-0.5 hover:bg-muted ${viewerVote === 1 ? "text-orange-400" : "text-muted-foreground"}`}
        aria-label="Upvote"
      >
        <ChevronUp className="h-5 w-5" />
      </button>
      <span className="text-xs font-medium tabular-nums">{formatScore(score)}</span>
      <button
        type="button"
        onClick={() => vote(-1)}
        className={`rounded p-0.5 hover:bg-muted ${viewerVote === -1 ? "text-blue-400" : "text-muted-foreground"}`}
        aria-label="Downvote"
      >
        <ChevronDown className="h-5 w-5" />
      </button>
    </div>
  );
}
