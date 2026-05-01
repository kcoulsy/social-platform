import { createFileRoute } from "@tanstack/react-router";
import { PostComposer } from "@/components/post/PostComposer";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/n/$slug/submit")({
  component: SubmitComponent,
});

function SubmitComponent() {
  const { slug } = Route.useParams();
  const { data: session } = authClient.useSession();

  if (!session) {
    return (
      <div className="py-16 text-center">
        <p className="text-xs text-muted-foreground">Sign in to create a post.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PostComposer nicheSlug={slug} />
    </div>
  );
}
