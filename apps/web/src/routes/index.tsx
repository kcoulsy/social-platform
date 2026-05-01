import { createFileRoute } from "@tanstack/react-router";
import { FeedList } from "@/components/feed/FeedList";

export const Route = createFileRoute("/")({
  component: HomeComponent,
});

function HomeComponent() {
  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Home
        </h1>
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
          your feed
        </span>
      </div>
      <FeedList />
    </div>
  );
}
