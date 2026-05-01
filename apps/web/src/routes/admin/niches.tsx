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
      <div className="container mx-auto max-w-3xl px-4 py-8 text-center text-muted-foreground">
        Not authorized
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-4 space-y-4">
      <h1 className="text-xl font-bold">Niche Management</h1>

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      )}

      {data?.items.map((n) => (
        <div key={n.id} className="flex items-center justify-between rounded-lg border bg-card px-4 py-3">
          <div>
            <p className="text-sm font-medium">n/{n.slug} — {n.name}</p>
            <p className="text-xs text-muted-foreground">
              {n.memberCount} members · {n.postCount} posts · Created {relativeTime(n.createdAt)}
            </p>
            {n.deletedAt && <p className="text-xs text-destructive">Deleted</p>}
          </div>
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
