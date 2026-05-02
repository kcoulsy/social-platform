import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Shield } from "lucide-react";

import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { qk } from "@/lib/queries";
import type { Niche } from "@/lib/types";
import { SubNav } from "@/components/sub-nav";

export const Route = createFileRoute("/mod/$slug/")({
  component: ModDashboardComponent,
});

function ModDashboardComponent() {
  const { slug } = Route.useParams();
  const { data: session } = authClient.useSession();

  const { data: niche } = useQuery({
    queryKey: qk.niche(slug),
    queryFn: () => api<Niche>(`/api/niches/${slug}`),
  });

  const canMod =
    session?.user?.role === "admin" ||
    niche?.viewerRole === "moderator" ||
    niche?.viewerRole === "owner";

  if (!session) {
    return (
      <div className="py-16 text-center">
        <p className="text-xs text-muted-foreground">Sign in to access mod tools.</p>
      </div>
    );
  }

  if (niche && !canMod) {
    return (
      <div className="py-16 text-center">
        <p className="text-xs text-muted-foreground">Not authorized.</p>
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

      {niche && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Members" value={niche.memberCount.toLocaleString()} />
          <Stat label="Posts" value={niche.postCount.toLocaleString()} />
          <Stat label="Role" value={niche.viewerRole ?? "—"} />
        </div>
      )}
    </div>
  );
}

export function ModHeader({ slug }: { slug: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-border/40 pb-3">
      <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
        <Shield className="h-5 w-5 text-primary" />
        Mod
      </h1>
      <span className="font-mono text-xs text-muted-foreground">n/{slug}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-card/30 px-4 py-3 ring-1 ring-foreground/5">
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  );
}
