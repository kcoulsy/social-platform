import { createFileRoute, redirect } from "@tanstack/react-router";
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
      <div className="container mx-auto max-w-2xl px-4 py-8 text-center text-muted-foreground">
        Sign in to create a post
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-6">
      <PostComposer nicheSlug={slug} />
    </div>
  );
}
