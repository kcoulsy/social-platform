import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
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
      toast.success("Niche created");
      navigate({ to: "/n/$slug", params: { slug: data.slug } });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Create a niche
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Carve out a corner of the platform for whatever you're into.
        </p>
      </div>

      <div className="space-y-4 rounded-lg bg-card/30 p-5 ring-1 ring-foreground/5">
        <Field label="Slug" hint="3–21 chars · lowercase letters, digits, hyphens">
          <Input
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            placeholder="programming"
            maxLength={21}
          />
        </Field>

        <Field label="Display name">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Programming"
            maxLength={50}
          />
        </Field>

        <Field label="Description" hint="Optional">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this niche about?"
            rows={3}
            maxLength={500}
            className="w-full resize-y rounded-md bg-card/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 ring-1 ring-foreground/10 transition-colors focus:outline-none focus:ring-primary/40"
          />
        </Field>

        <label className="flex items-center gap-2 py-1 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={isNsfw}
            onChange={(e) => setIsNsfw(e.target.checked)}
            className="accent-primary"
          />
          Mark as NSFW community
        </label>

        <Button
          onClick={() => mut.mutate()}
          disabled={!slug || !name || mut.isPending}
          className="w-full"
        >
          {mut.isPending ? "Creating…" : "Create niche"}
        </Button>
      </div>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <label className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {label}
        </label>
        {hint && (
          <span className="text-[10px] text-muted-foreground/60">{hint}</span>
        )}
      </div>
      {children}
    </div>
  );
}
