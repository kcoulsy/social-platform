import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import type { Niche } from "@/lib/types";
import { FeedList } from "@/components/feed/FeedList";
import { NicheHeader } from "@/components/niche/NicheHeader";

export const Route = createFileRoute("/n/$slug/")({
  component: NicheComponent,
});

function NicheComponent() {
  const { slug } = Route.useParams();

  const { data: niche, isLoading } = useQuery({
    queryKey: qk.niche(slug),
    queryFn: () => api<Niche>(`/api/niches/${slug}`),
  });

  if (isLoading) {
    return <div className="h-48 animate-pulse bg-card/40 ring-1 ring-foreground/5" />;
  }

  if (!niche) {
    return (
      <div className="py-16 text-center">
        <h2 className="text-lg font-semibold text-foreground">Niche not found.</h2>
        <p className="mt-2 text-xs text-muted-foreground">
          n/{slug} doesn't exist (or has been removed).
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <NicheHeader niche={niche} />
      <FeedList nicheSlug={slug} />
    </div>
  );
}
