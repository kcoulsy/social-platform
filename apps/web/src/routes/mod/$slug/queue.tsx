import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { qk } from "@/lib/queries";
import type { Niche } from "@/lib/types";
import { relativeTime } from "@/lib/format";
import { SubNav } from "@/components/sub-nav";
import { EmptyState } from "@/components/empty-state";
import { ModHeader } from "./index";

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

  const { data: niche } = useQuery({
    queryKey: qk.niche(slug),
    queryFn: () => api<Niche>(`/api/niches/${slug}`),
  });

  const { data, isLoading } = useQuery({
    queryKey: qk.modQueue(slug, 1),
    queryFn: () =>
      api<{ items: Report[]; total: number }>(
        `/api/reports?nicheSlug=${slug}&status=open&limit=50`,
      ),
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
      <div className="py-16 text-center">
        <p className="text-xs text-muted-foreground">Sign in required.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ModHeader slug={slug} />

      <SubNav
        tabs={[
          { to: "/mod/$slug", label: "Overview", params: { slug }, exact: true },
          { to: "/mod/$slug/queue", label: "Queue", params: { slug } },
          { to: "/mod/$slug/bans", label: "Bans", params: { slug } },
          ...(niche?.viewerRole === "owner" || session?.user?.role === "admin"
            ? [{ to: "/mod/$slug/settings" as const, label: "Settings", params: { slug } }]
            : []),
        ]}
      />

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse bg-foreground/5" />
          ))}
        </div>
      )}

      {data && data.items.length === 0 && !isLoading && (
        <EmptyState title="Queue is empty." subtitle="Nothing pending review right now." />
      )}

      {data && data.items.length > 0 && (
        <div className="overflow-hidden rounded-md bg-card/30 ring-1 ring-foreground/5">
          <div className="divide-y divide-border/40">
            {data.items.map((r) => (
              <div key={r.id} className="flex items-start justify-between gap-3 px-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">
                  {r.post ? r.post.title : `“${r.comment?.body?.slice(0, 80)}…”`}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Reported by{" "}
                  <span className="text-foreground/80">u/{r.reporter.handle}</span> ·{" "}
                  {relativeTime(r.createdAt)}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  <span className="text-muted-foreground/60">Reason:</span> {r.reason}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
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
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
