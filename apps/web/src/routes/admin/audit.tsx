import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { qk } from "@/lib/queries";
import { relativeTime } from "@/lib/format";
import type { PageMeta } from "@/lib/types";
import { SubNav } from "@/components/sub-nav";
import { AdminHeader } from "./index";
import { Pager } from "./users";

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
      <div className="py-16 text-center">
        <p className="text-xs text-muted-foreground">Not authorized.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminHeader />
      <SubNav
        tabs={[
          { to: "/admin", label: "Overview", exact: true },
          { to: "/admin/users", label: "Users" },
          { to: "/admin/niches", label: "Niches" },
          { to: "/admin/audit", label: "Audit" },
        ]}
      />

      {isLoading && (
        <div className="space-y-1">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-8 animate-pulse bg-foreground/5" />
          ))}
        </div>
      )}

      {data && (
        <div className="overflow-hidden rounded-md bg-card/30 ring-1 ring-foreground/5">
          <div className="divide-y divide-border/30 font-mono text-[11px]">
            {data.items.map((e) => (
              <div key={e.id} className="px-3 py-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-foreground">u/{e.actor.handle}</span>{" "}
                    <span className="text-primary">{e.action}</span>{" "}
                    <span className="text-muted-foreground">
                      {e.targetType}:{e.targetId.slice(0, 8)}
                    </span>
                    {e.niche && (
                      <span className="text-muted-foreground"> in n/{e.niche.slug}</span>
                    )}
                  </div>
                  <span className="shrink-0 text-muted-foreground/70">
                    {relativeTime(e.createdAt)}
                  </span>
                </div>
                {e.reason && (
                  <p className="mt-0.5 text-muted-foreground">
                    <span className="text-muted-foreground/60">reason:</span> {e.reason}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {data && data.totalPages > 1 && (
        <Pager
          page={page}
          total={data.totalPages}
          onPrev={() => setPage((p) => Math.max(1, p - 1))}
          onNext={() => setPage((p) => Math.min(data.totalPages, p + 1))}
        />
      )}
    </div>
  );
}
