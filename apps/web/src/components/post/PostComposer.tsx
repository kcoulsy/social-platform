import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
import { Label } from "@social-platform/ui/components/label";
import { api } from "@/lib/api";
import { MediaUploader } from "./MediaUploader";

type PostType = "text" | "image" | "video";

interface Props {
  nicheSlug: string;
}

export function PostComposer({ nicheSlug }: Props) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<PostType>("text");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [media, setMedia] = useState<unknown>(null);

  const mut = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = { type: tab, nicheSlug, title };
      if (tab === "text") payload.body = body;
      if (tab === "image" && media) { payload.body = body || undefined; payload.media = media; }
      if (tab === "video" && media) { payload.body = body || undefined; payload.media = media; }
      return api<{ id: string; slug: string }>("/api/posts", { method: "POST", json: payload });
    },
    onSuccess: (data) => {
      toast.success("Post created!");
      navigate({ to: `/n/${nicheSlug}/comments/${data.id}/${data.slug}` });
    },
    onError: (e) => toast.error(e.message),
  });

  const canSubmit =
    title.trim().length > 0 &&
    (tab === "text" ? body.trim().length > 0 : media !== null);

  return (
    <div className="space-y-4 rounded-lg border bg-card p-4">
      <h2 className="font-semibold">New post in n/{nicheSlug}</h2>

      <div className="flex rounded-md border text-sm">
        {(["text", "image", "video"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { setTab(t); setMedia(null); }}
            className={`flex-1 py-2 capitalize first:rounded-l-md last:rounded-r-md ${
              tab === t
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-1">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Post title"
          maxLength={200}
        />
      </div>

      {(tab === "image" || tab === "video") && (
        <MediaUploader
          kind={tab}
          onUpload={(result) => setMedia(result)}
          onClear={() => setMedia(null)}
        />
      )}

      <div className="space-y-1">
        <Label htmlFor="body">{tab === "text" ? "Body" : "Caption (optional)"}</Label>
        <textarea
          id="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={tab === "text" ? "Write something…" : "Optional caption…"}
          rows={tab === "text" ? 6 : 2}
          maxLength={tab === "text" ? 40000 : 2000}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
        />
      </div>

      <Button
        onClick={() => mut.mutate()}
        disabled={!canSubmit || mut.isPending}
        className="w-full"
      >
        {mut.isPending ? "Submitting…" : "Submit Post"}
      </Button>
    </div>
  );
}
