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
import { SubNav } from "@/components/sub-nav";
import { AdminHeader } from "./index";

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

      <Input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
        }}
        placeholder="Search by handle or email…"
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
          <div className="grid grid-cols-[1fr_auto_auto] gap-3 border-b border-border/40 px-3 py-2 text-[10px] uppercase tracking-wider text-muted-foreground">
            <span>User</span>
            <span>Role</span>
            <span>Action</span>
          </div>
          <div className="divide-y divide-border/30">
            {data.items.map((u) => (
              <div
                key={u.id}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-3 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">
                    {u.name}{" "}
                    <span className="text-muted-foreground">u/{u.handle}</span>
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {u.email}
                  </p>
                  {u.bannedAt && (
                    <p className="text-[11px] text-destructive">Banned</p>
                  )}
                </div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  {u.role}
                </span>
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

export function Pager({
  page,
  total,
  onPrev,
  onNext,
}: {
  page: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center justify-center gap-2 text-xs">
      <Button variant="outline" size="sm" onClick={onPrev} disabled={page === 1}>
        Prev
      </Button>
      <span className="px-2 font-mono text-muted-foreground">
        {page} / {total}
      </span>
      <Button variant="outline" size="sm" onClick={onNext} disabled={page === total}>
        Next
      </Button>
    </div>
  );
}
