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
    return (
      <div className="container mx-auto max-w-3xl px-4 py-4">
        <div className="h-32 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (!niche) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-8 text-center text-muted-foreground">
        Niche not found
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-4 space-y-4">
      <NicheHeader niche={niche} />
      <FeedList nicheSlug={slug} />
    </div>
  );
}
