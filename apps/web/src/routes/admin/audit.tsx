import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@social-platform/ui/components/button";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { qk } from "@/lib/queries";
import { relativeTime } from "@/lib/format";
import type { PageMeta } from "@/lib/types";

export const Route = createFileRoute("/admin/audit")({
  component: AdminAuditComponent,
});

interface AuditEntry {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string | null;
  createdAt: string;
  actor: { handle: string };
  niche: { slug: string } | null;
}

function AdminAuditComponent() {
  const { data: session } = authClient.useSession();
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: qk.adminAudit(page),
    queryFn: () => api<PageMeta<AuditEntry>>(`/api/admin/audit?page=${page}`),
    enabled: !!session && session.user.role === "admin",
  });

  if (!session || session.user.role !== "admin") {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-8 text-center text-muted-foreground">
        Not authorized
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-4 space-y-4">
      <h1 className="text-xl font-bold">Audit Log</h1>

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      )}

      {data?.items.map((e) => (
        <div key={e.id} className="rounded-lg border bg-card px-4 py-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="font-medium">u/{e.actor.handle}</span>
              {" "}
              <span className="font-mono text-xs text-primary">{e.action}</span>
              {" "}
              <span className="text-muted-foreground">{e.targetType}:{e.targetId.slice(0, 8)}</span>
              {e.niche && (
                <span className="text-muted-foreground"> in n/{e.niche.slug}</span>
              )}
            </div>
            <span className="shrink-0 text-xs text-muted-foreground">{relativeTime(e.createdAt)}</span>
          </div>
          {e.reason && <p className="mt-0.5 text-xs text-muted-foreground">Reason: {e.reason}</p>}
        </div>
      ))}

      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
            Previous
          </Button>
          <span className="py-2 text-sm">{page} / {data.totalPages}</span>
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))} disabled={page === data.totalPages}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
