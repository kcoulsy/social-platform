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
      <div className="container mx-auto max-w-3xl px-4 py-8 text-center text-muted-foreground">
        Sign in required
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-4 space-y-4">
      <h1 className="text-xl font-bold">Banned Users — n/{slug}</h1>

      <div className="rounded-lg border bg-card p-4 space-y-3">
        <h2 className="font-semibold text-sm">Ban a user</h2>
        <div className="flex gap-2">
          <Input
            value={banHandle}
            onChange={(e) => setBanHandle(e.target.value)}
            placeholder="Handle"
            className="flex-1"
          />
          <Input
            value={banReason}
            onChange={(e) => setBanReason(e.target.value)}
            placeholder="Reason (optional)"
            className="flex-1"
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
            <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      )}

      {data?.items.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">No banned users</p>
      )}

      {data?.items.map((ban) => (
        <div key={ban.id} className="flex items-center justify-between rounded-lg border bg-card px-4 py-3">
          <div>
            <p className="text-sm font-medium">u/{ban.user.handle}</p>
            {ban.reason && <p className="text-xs text-muted-foreground">{ban.reason}</p>}
            <p className="text-xs text-muted-foreground">Banned {relativeTime(ban.createdAt)}</p>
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
  );
}
