import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { qk } from "@/lib/queries";
import { relativeTime } from "@/lib/format";

export const Route = createFileRoute("/mod/$slug/queue")({
  component: ModQueueComponent,
});

interface Report {
  id: string;
  reason: string;
  status: string;
  createdAt: string;
  reporter: { handle: string };
  post?: { id: string; title: string; status: string; slug: string };
  comment?: { id: string; body: string; status: string };
}

function ModQueueComponent() {
  const { slug } = Route.useParams();
  const { data: session } = authClient.useSession();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: qk.modQueue(slug, 1),
    queryFn: () => api<{ items: Report[]; total: number }>(`/api/reports?nicheSlug=${slug}&status=open&limit=50`),
    enabled: !!session,
  });

  const resolveMut = useMutation({
    mutationFn: ({ reportId, action }: { reportId: string; action: string }) =>
      api(`/api/reports/${reportId}/resolve`, { method: "POST", json: { action } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.modQueue(slug, 1) });
      toast.success("Report resolved");
    },
    onError: (e) => toast.error(e.message),
  });

  if (!session) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-8 text-center text-muted-foreground">
        Sign in required
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-4 space-y-4">
      <h1 className="text-xl font-bold">Mod Queue — n/{slug}</h1>

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      )}

      {data?.items.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">Queue is empty</p>
      )}

      {data?.items.map((r) => (
        <div key={r.id} className="rounded-lg border bg-card p-4 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium">
                {r.post ? `Post: ${r.post.title}` : `Comment: ${r.comment?.body?.slice(0, 80)}…`}
              </p>
              <p className="text-xs text-muted-foreground">
                Reported by u/{r.reporter.handle} · {relativeTime(r.createdAt)}
              </p>
              <p className="text-xs text-muted-foreground">Reason: {r.reason}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => resolveMut.mutate({ reportId: r.id, action: "dismiss" })}
                disabled={resolveMut.isPending}
              >
                Dismiss
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => resolveMut.mutate({ reportId: r.id, action: "remove" })}
                disabled={resolveMut.isPending}
              >
                Remove
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
