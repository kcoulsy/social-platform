import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";

import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { qk } from "@/lib/queries";
import type { Niche } from "@/lib/types";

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
      <div className="container mx-auto max-w-3xl px-4 py-8 text-center text-muted-foreground">
        Sign in to access mod tools
      </div>
    );
  }

  if (niche && !canMod) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-8 text-center text-muted-foreground">
        Not authorized
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-4 space-y-4">
      <h1 className="text-xl font-bold">Mod Dashboard — n/{slug}</h1>
      {niche && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border bg-card p-4">
            <p className="text-2xl font-bold">{niche.memberCount.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">Members</p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <p className="text-2xl font-bold">{niche.postCount.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">Posts</p>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Link
          to="/mod/$slug/queue"
          params={{ slug }}
          className="rounded-lg border bg-card px-4 py-3 text-sm font-medium hover:bg-muted"
        >
          Mod Queue
        </Link>
        <Link
          to="/mod/$slug/bans"
          params={{ slug }}
          className="rounded-lg border bg-card px-4 py-3 text-sm font-medium hover:bg-muted"
        >
          Banned Users
        </Link>
      </div>
    </div>
  );
}
