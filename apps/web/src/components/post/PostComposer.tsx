import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
import { api } from "@/lib/api";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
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
      if (tab === "image" && media) {
        payload.body = body || undefined;
        payload.media = media;
      }
      if (tab === "video" && media) {
        payload.body = body || undefined;
        payload.media = media;
      }
      return api<{ id: string; slug: string }>("/api/posts", {
        method: "POST",
        json: payload,
      });
    },
    onSuccess: (data) => {
      toast.success("Post created");
      navigate({ to: `/n/${nicheSlug}/comments/${data.id}/${data.slug}` });
    },
    onError: (e) => toast.error(e.message),
  });

  const canSubmit =
    title.trim().length > 0 &&
    (tab === "text" ? body.trim().length > 0 : media !== null);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          New post
        </h1>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          posting to n/{nicheSlug}
        </p>
      </div>

      <div className="flex border-b border-border/50">
        {(["text", "image", "video"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setMedia(null);
            }}
            className={`relative flex-1 px-3 py-2 text-xs font-medium capitalize transition-colors ${
              tab === t ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
            {tab === t && (
              <span
                aria-hidden
                className="absolute inset-x-0 -bottom-px h-px bg-primary shadow-[0_0_8px_var(--primary)]"
              />
            )}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <label className="text-[11px] uppercase tracking-wider text-muted-foreground">
          Title
        </label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Say something interesting…"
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

      <div className="space-y-1.5">
        <label className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {tab === "text" ? "Body" : "Caption (optional)"}
        </label>
        {tab === "text" ? (
          <RichTextEditor
            value={body}
            onChange={setBody}
            placeholder="Markdown supported."
            maxLength={40000}
            minRows={8}
          />
        ) : (
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Optional caption…"
            rows={2}
            maxLength={2000}
            className="w-full resize-y rounded-md bg-card/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 ring-1 ring-foreground/10 transition-colors focus:outline-none focus:ring-primary/40"
          />
        )}
      </div>

      <Button
        onClick={() => mut.mutate()}
        disabled={!canSubmit || mut.isPending}
        className="w-full"
      >
        {mut.isPending ? "Submitting…" : "Submit post"}
      </Button>
    </div>
  );
}
