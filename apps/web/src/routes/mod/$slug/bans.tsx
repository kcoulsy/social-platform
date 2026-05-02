import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { qk } from "@/lib/queries";
import { relativeTime } from "@/lib/format";
import type { Niche } from "@/lib/types";
import { SubNav } from "@/components/sub-nav";
import { EmptyState } from "@/components/empty-state";
import { ModHeader } from "./index";

export const Route = createFileRoute("/mod/$slug/bans")({
  component: ModBansComponent,
});

interface Ban {
  id: string;
  reason: string | null;
  expiresAt: string | null;
  createdAt: string;
  user: { id: string; handle: string; name: string };
}

function ModBansComponent() {
  const { slug } = Route.useParams();
  const { data: session } = authClient.useSession();
  const qc = useQueryClient();
  const [banHandle, setBanHandle] = useState("");
  const [banReason, setBanReason] = useState("");

  const { data: niche } = useQuery({
    queryKey: qk.niche(slug),
    queryFn: () => api<Niche>(`/api/niches/${slug}`),
  });

  const { data, isLoading } = useQuery({
    queryKey: qk.modBans(slug, 1),
    queryFn: () => api<{ items: Ban[]; total: number }>(`/api/n/${slug}/mod/bans`),
    enabled: !!session,
  });

  const banMut = useMutation({
    mutationFn: () =>
      api(`/api/n/${slug}/mod/bans`, {
        method: "POST",
        json: { handle: banHandle, reason: banReason || undefined },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.modBans(slug, 1) });
      setBanHandle("");
      setBanReason("");
      toast.success("User banned");
    },
    onError: (e) => toast.error(e.message),
  });

  const unbanMut = useMutation({
    mutationFn: (userId: string) =>
      api(`/api/n/${slug}/mod/bans/${userId}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.modBans(slug, 1) });
      toast.success("User unbanned");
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

      <div className="space-y-3 rounded-md bg-card/30 p-4 ring-1 ring-foreground/5">
        <h2 className="text-[11px] uppercase tracking-wider text-muted-foreground">
          Ban a user
        </h2>
        <div className="flex flex-wrap gap-2">
          <Input
            value={banHandle}
            onChange={(e) => setBanHandle(e.target.value)}
            placeholder="Handle"
            className="min-w-[160px] flex-1"
          />
          <Input
            value={banReason}
            onChange={(e) => setBanReason(e.target.value)}
            placeholder="Reason (optional)"
            className="min-w-[200px] flex-[2]"
          />
          <Button
            onClick={() => banMut.mutate()}
            disabled={!banHandle || banMut.isPending}
            size="sm"
          >
            Ban
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse bg-foreground/5" />
          ))}
        </div>
      )}

      {data && data.items.length === 0 && !isLoading && (
        <EmptyState title="No bans." subtitle="No one is banned from this niche." />
      )}

      {data && data.items.length > 0 && (
        <div className="overflow-hidden rounded-md bg-card/30 ring-1 ring-foreground/5">
          <div className="divide-y divide-border/40">
            {data.items.map((ban) => (
              <div
                key={ban.id}
                className="flex items-center justify-between gap-3 px-3 py-3"
              >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">u/{ban.user.handle}</p>
                {ban.reason && (
                  <p className="text-[11px] text-muted-foreground">{ban.reason}</p>
                )}
                <p className="text-[11px] text-muted-foreground/70">
                  Banned {relativeTime(ban.createdAt)}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => unbanMut.mutate(ban.user.id)}
                disabled={unbanMut.isPending}
              >
                Unban
              </Button>
            </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
