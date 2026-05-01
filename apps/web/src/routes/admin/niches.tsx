import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { qk } from "@/lib/queries";
import type { PageMeta } from "@/lib/types";
import { relativeTime } from "@/lib/format";
import { SubNav } from "@/components/sub-nav";
import { AdminHeader } from "./index";
import { Pager } from "./users";

export const Route = createFileRoute("/admin/niches")({
  component: AdminNichesComponent,
});

interface AdminNiche {
  id: string;
  slug: string;
  name: string;
  memberCount: number;
  postCount: number;
  createdAt: string;
  deletedAt: string | null;
}

function AdminNichesComponent() {
  const { data: session } = authClient.useSession();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: qk.adminNiches(page),
    queryFn: () => api<PageMeta<AdminNiche>>(`/api/admin/niches?page=${page}`),
    enabled: !!session && session.user.role === "admin",
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      api(`/api/admin/niches/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-niches"] });
      toast.success("Niche deleted");
    },
    onError: (e) => toast.error(e.message),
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
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse bg-foreground/5" />
          ))}
        </div>
      )}

      {data && (
        <div className="overflow-hidden rounded-md bg-card/30 ring-1 ring-foreground/5">
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-3 border-b border-border/40 px-3 py-2 text-[10px] uppercase tracking-wider text-muted-foreground">
            <span>Niche</span>
            <span>Members</span>
            <span>Posts</span>
            <span></span>
          </div>
          <div className="divide-y divide-border/30">
            {data.items.map((n) => (
              <div
                key={n.id}
                className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">
                    n/{n.slug}{" "}
                    <span className="text-muted-foreground">— {n.name}</span>
                  </p>
                  <p className="text-[11px] text-muted-foreground/70">
                    Created {relativeTime(n.createdAt)}
                  </p>
                  {n.deletedAt && (
                    <p className="text-[11px] text-destructive">Deleted</p>
                  )}
                </div>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {n.memberCount.toLocaleString()}
                </span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {n.postCount.toLocaleString()}
                </span>
                {!n.deletedAt && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => deleteMut.mutate(n.id)}
                    disabled={deleteMut.isPending}
                  >
                    Delete
                  </Button>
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
