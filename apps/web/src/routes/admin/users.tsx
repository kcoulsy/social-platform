import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { qk } from "@/lib/queries";
import type { PageMeta } from "@/lib/types";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsersComponent,
});

interface AdminUser {
  id: string;
  name: string;
  handle: string;
  email: string;
  role: string;
  bannedAt: string | null;
  createdAt: string;
}

function AdminUsersComponent() {
  const { data: session } = authClient.useSession();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: qk.adminUsers(q, page),
    queryFn: () =>
      api<PageMeta<AdminUser>>(
        `/api/admin/users?q=${encodeURIComponent(q)}&page=${page}`,
      ),
    enabled: !!session && session.user.role === "admin",
  });

  const banMut = useMutation({
    mutationFn: (userId: string) =>
      api(`/api/admin/users/${userId}/ban`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("User banned");
    },
    onError: (e) => toast.error(e.message),
  });

  const unbanMut = useMutation({
    mutationFn: (userId: string) =>
      api(`/api/admin/users/${userId}/unban`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("User unbanned");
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
      <h1 className="text-xl font-bold">User Management</h1>

      <Input
        value={q}
        onChange={(e) => { setQ(e.target.value); setPage(1); }}
        placeholder="Search by handle or email…"
      />

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      )}

      {data?.items.map((u) => (
        <div key={u.id} className="flex items-center justify-between rounded-lg border bg-card px-4 py-3">
          <div>
            <p className="text-sm font-medium">{u.name} · u/{u.handle}</p>
            <p className="text-xs text-muted-foreground">{u.email} · {u.role}</p>
            {u.bannedAt && <p className="text-xs text-destructive">Banned</p>}
          </div>
          <div className="flex gap-2">
            {u.bannedAt ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => unbanMut.mutate(u.id)}
                disabled={unbanMut.isPending}
              >
                Unban
              </Button>
            ) : (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => banMut.mutate(u.id)}
                disabled={banMut.isPending}
              >
                Ban
              </Button>
            )}
          </div>
        </div>
      ))}

      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <span className="py-2 text-sm">{page} / {data.totalPages}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            disabled={page === data.totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
