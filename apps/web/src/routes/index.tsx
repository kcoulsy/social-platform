import { createFileRoute } from "@tanstack/react-router";
import { FeedList } from "@/components/feed/FeedList";

export const Route = createFileRoute("/")({
  component: HomeComponent,
});

function HomeComponent() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-4">
      <h1 className="mb-4 text-xl font-bold">Home Feed</h1>
      <FeedList />
    </div>
  );
}
