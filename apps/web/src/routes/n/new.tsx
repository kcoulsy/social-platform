import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
import { Label } from "@social-platform/ui/components/label";
import { api } from "@/lib/api";

export const Route = createFileRoute("/n/new")({
  component: NewNicheComponent,
});

function NewNicheComponent() {
  const navigate = useNavigate();
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isNsfw, setIsNsfw] = useState(false);

  const mut = useMutation({
    mutationFn: () =>
      api<{ id: string; slug: string }>("/api/niches", {
        method: "POST",
        json: { slug, name, description: description || undefined, isNsfw },
      }),
    onSuccess: (data) => {
      toast.success("Niche created!");
      navigate({ to: "/n/$slug", params: { slug: data.slug } });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="container mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-6 text-xl font-bold">Create a Niche</h1>
      <div className="space-y-4 rounded-lg border bg-card p-6">
        <div className="space-y-1">
          <Label htmlFor="slug">Slug (unique identifier)</Label>
          <Input
            id="slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            placeholder="e.g. programming"
            maxLength={21}
          />
          <p className="text-xs text-muted-foreground">
            3–21 characters, lowercase letters, digits, hyphens only
          </p>
        </div>

        <div className="space-y-1">
          <Label htmlFor="name">Display Name</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Programming"
            maxLength={50}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="desc">Description (optional)</Label>
          <textarea
            id="desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this niche about?"
            rows={3}
            maxLength={500}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isNsfw}
            onChange={(e) => setIsNsfw(e.target.checked)}
            className="rounded"
          />
          NSFW community
        </label>

        <Button
          onClick={() => mut.mutate()}
          disabled={!slug || !name || mut.isPending}
          className="w-full"
        >
          {mut.isPending ? "Creating…" : "Create Niche"}
        </Button>
      </div>
    </div>
  );
}
