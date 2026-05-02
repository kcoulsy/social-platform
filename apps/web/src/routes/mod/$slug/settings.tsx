import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { nicheHue } from "@/lib/niche-color";
import { qk } from "@/lib/queries";
import type { Niche, NicheLink, NicheRelated, NicheRule } from "@/lib/types";
import { SubNav } from "@/components/sub-nav";
import { ModHeader } from "./index";

export const Route = createFileRoute("/mod/$slug/settings")({
  component: NicheSettingsComponent,
});

function NicheSettingsComponent() {
  const { slug } = Route.useParams();
  const { data: session } = authClient.useSession();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: niche } = useQuery({
    queryKey: qk.niche(slug),
    queryFn: () => api<Niche>(`/api/niches/${slug}`),
  });

  const isOwner =
    session?.user?.role === "admin" || niche?.viewerRole === "owner";

  // ── General ──────────────────────────────────────────────────────────────────
  const [name, setName] = useState<string | null>(null);
  const [description, setDescription] = useState<string | null>(null);
  const [badgeHue, setBadgeHue] = useState<number | null | undefined>(undefined);
  const [confirmDelete, setConfirmDelete] = useState("");

  const resolvedName = name ?? niche?.name ?? "";
  const resolvedDescription = description ?? niche?.description ?? "";
  const resolvedHue = badgeHue !== undefined ? badgeHue : (niche?.badgeHue ?? null);
  const previewHue = nicheHue(slug, resolvedHue);

  const updateMut = useMutation({
    mutationFn: () =>
      api<Niche>(`/api/niches/${slug}`, {
        method: "PATCH",
        json: { name: resolvedName, description: resolvedDescription || null, badgeHue: resolvedHue },
      }),
    onSuccess: (updated) => {
      qc.setQueryData(qk.niche(slug), updated);
      toast.success("Settings saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: () => api(`/api/niches/${slug}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Niche deleted");
      navigate({ to: "/" });
    },
    onError: (e) => toast.error(e.message),
  });

  // ── Rules ─────────────────────────────────────────────────────────────────────
  const { data: rulesData } = useQuery({
    queryKey: qk.nicheRules(slug),
    queryFn: () => api<NicheRule[]>(`/api/niches/${slug}/rules`),
    enabled: isOwner,
  });
  const [rules, setRules] = useState<Array<{ title: string; body: string }>>([]);
  useEffect(() => {
    if (rulesData) setRules(rulesData.map((r) => ({ title: r.title, body: r.body ?? "" })));
  }, [rulesData]);

  const rulesMut = useMutation({
    mutationFn: () =>
      api(`/api/niches/${slug}/rules`, {
        method: "PUT",
        json: rules.map((r) => ({ title: r.title, body: r.body || null })),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.nicheRules(slug) });
      toast.success("Rules saved");
    },
    onError: (e) => toast.error(e.message),
  });

  // ── Links ─────────────────────────────────────────────────────────────────────
  const { data: linksData } = useQuery({
    queryKey: qk.nicheLinks(slug),
    queryFn: () => api<NicheLink[]>(`/api/niches/${slug}/links`),
    enabled: isOwner,
  });
  const [links, setLinks] = useState<Array<{ label: string; url: string }>>([]);
  useEffect(() => {
    if (linksData) setLinks(linksData.map((l) => ({ label: l.label, url: l.url })));
  }, [linksData]);

  const linksMut = useMutation({
    mutationFn: () =>
      api(`/api/niches/${slug}/links`, { method: "PUT", json: links }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.nicheLinks(slug) });
      toast.success("Links saved");
    },
    onError: (e) => toast.error(e.message),
  });

  // ── Related ───────────────────────────────────────────────────────────────────
  const { data: relatedData } = useQuery({
    queryKey: qk.nicheRelated(slug),
    queryFn: () => api<NicheRelated[]>(`/api/niches/${slug}/related`),
    enabled: isOwner,
  });
  const [relatedSlugs, setRelatedSlugs] = useState<string[]>([]);
  const [relatedInput, setRelatedInput] = useState("");
  useEffect(() => {
    if (relatedData) setRelatedSlugs(relatedData.map((r) => r.slug));
  }, [relatedData]);

  const relatedMut = useMutation({
    mutationFn: () =>
      api(`/api/niches/${slug}/related`, { method: "PUT", json: relatedSlugs }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.nicheRelated(slug) });
      toast.success("Related communities saved");
    },
    onError: (e) => toast.error(e.message),
  });

  if (!session) {
    return (
      <div className="py-16 text-center">
        <p className="text-xs text-muted-foreground">Sign in required.</p>
      </div>
    );
  }

  if (niche && !isOwner) {
    return (
      <div className="py-16 text-center">
        <p className="text-xs text-muted-foreground">Owner access required.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ModHeader slug={slug} />

      <SubNav
        tabs={[
          { to: "/mod/$slug", label: "Overview", params: { slug }, exact: true },
          { to: "/mod/$slug/queue", label: "Queue", params: { slug } },
          { to: "/mod/$slug/bans", label: "Bans", params: { slug } },
          { to: "/mod/$slug/settings", label: "Settings", params: { slug } },
        ]}
      />

      {/* General */}
      <div className="space-y-5 rounded-lg bg-card/30 p-5 ring-1 ring-foreground/5">
        <h2 className="text-[11px] uppercase tracking-wider text-muted-foreground">General</h2>

        <Field label="Display name">
          <Input
            value={resolvedName}
            onChange={(e) => setName(e.target.value)}
            placeholder="Niche name"
            maxLength={50}
          />
        </Field>

        <Field label="Description" hint="Optional · max 500 chars">
          <textarea
            value={resolvedDescription}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this niche about?"
            rows={3}
            maxLength={500}
            className="w-full resize-y rounded-md bg-card/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 ring-1 ring-foreground/10 transition-colors focus:outline-none focus:ring-primary/40"
          />
        </Field>

        <Field
          label="Badge colour"
          hint={resolvedHue === null ? "Auto (derived from slug)" : `Hue ${resolvedHue}°`}
        >
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div
                className="h-7 w-20 rounded-sm ring-1 ring-foreground/10"
                style={{ backgroundColor: `oklch(0.22 0.05 ${previewHue})` }}
              />
              <span
                className="inline-flex items-center rounded-sm px-1.5 py-0.5 text-[11px] font-semibold tracking-tight ring-1 ring-foreground/10"
                style={{
                  backgroundColor: `oklch(0.22 0.05 ${previewHue})`,
                  color: `oklch(0.85 0.12 ${previewHue})`,
                }}
              >
                n/{niche?.name ?? slug}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={359}
              value={resolvedHue ?? previewHue}
              onChange={(e) => setBadgeHue(Number(e.target.value))}
              className="w-full accent-primary"
              style={{
                background: `linear-gradient(to right, oklch(0.55 0.2 0), oklch(0.55 0.2 60), oklch(0.55 0.2 120), oklch(0.55 0.2 180), oklch(0.55 0.2 240), oklch(0.55 0.2 300), oklch(0.55 0.2 360))`,
              }}
            />
            {resolvedHue !== null && (
              <button
                type="button"
                onClick={() => setBadgeHue(null)}
                className="text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Reset to auto
              </button>
            )}
          </div>
        </Field>

        <Button
          onClick={() => updateMut.mutate()}
          disabled={updateMut.isPending || !resolvedName.trim()}
          className="w-full"
        >
          {updateMut.isPending ? "Saving…" : "Save settings"}
        </Button>
      </div>

      {/* Rules */}
      <div className="space-y-4 rounded-lg bg-card/30 p-5 ring-1 ring-foreground/5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Rules <span className="normal-case text-muted-foreground/50">({rules.length}/20)</span>
          </h2>
          <button
            type="button"
            onClick={() => setRules((r) => [...r, { title: "", body: "" }])}
            disabled={rules.length >= 20}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground ring-1 ring-foreground/10 transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
          >
            <Plus className="h-3 w-3" /> Add rule
          </button>
        </div>

        {rules.length === 0 && (
          <p className="text-xs text-muted-foreground/60">No rules yet.</p>
        )}

        <div className="space-y-3">
          {rules.map((rule, i) => (
            <div key={i} className="flex gap-2">
              <GripVertical className="mt-2 h-4 w-4 shrink-0 text-muted-foreground/30" />
              <div className="flex-1 space-y-1.5">
                <Input
                  value={rule.title}
                  onChange={(e) =>
                    setRules((rs) =>
                      rs.map((r, j) => (j === i ? { ...r, title: e.target.value } : r)),
                    )
                  }
                  placeholder={`Rule ${i + 1} title`}
                  maxLength={100}
                />
                <textarea
                  value={rule.body}
                  onChange={(e) =>
                    setRules((rs) =>
                      rs.map((r, j) => (j === i ? { ...r, body: e.target.value } : r)),
                    )
                  }
                  placeholder="Description (optional)"
                  rows={2}
                  maxLength={500}
                  className="w-full resize-none rounded-md bg-card/40 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 ring-1 ring-foreground/10 transition-colors focus:outline-none focus:ring-primary/40"
                />
              </div>
              <button
                type="button"
                onClick={() => setRules((rs) => rs.filter((_, j) => j !== i))}
                className="mt-1.5 self-start rounded-md p-1 text-muted-foreground/50 transition-colors hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <Button
          onClick={() => rulesMut.mutate()}
          disabled={rulesMut.isPending || rules.some((r) => !r.title.trim())}
          className="w-full"
          variant="outline"
        >
          {rulesMut.isPending ? "Saving…" : "Save rules"}
        </Button>
      </div>

      {/* Links */}
      <div className="space-y-4 rounded-lg bg-card/30 p-5 ring-1 ring-foreground/5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Links <span className="normal-case text-muted-foreground/50">({links.length}/20)</span>
          </h2>
          <button
            type="button"
            onClick={() => setLinks((l) => [...l, { label: "", url: "" }])}
            disabled={links.length >= 20}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground ring-1 ring-foreground/10 transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
          >
            <Plus className="h-3 w-3" /> Add link
          </button>
        </div>

        {links.length === 0 && (
          <p className="text-xs text-muted-foreground/60">No links yet.</p>
        )}

        <div className="space-y-2">
          {links.map((link, i) => (
            <div key={i} className="flex gap-2">
              <GripVertical className="mt-2 h-4 w-4 shrink-0 text-muted-foreground/30" />
              <Input
                value={link.label}
                onChange={(e) =>
                  setLinks((ls) =>
                    ls.map((l, j) => (j === i ? { ...l, label: e.target.value } : l)),
                  )
                }
                placeholder="Label"
                maxLength={100}
                className="flex-1"
              />
              <Input
                value={link.url}
                onChange={(e) =>
                  setLinks((ls) =>
                    ls.map((l, j) => (j === i ? { ...l, url: e.target.value } : l)),
                  )
                }
                placeholder="https://…"
                maxLength={2048}
                className="flex-[2]"
              />
              <button
                type="button"
                onClick={() => setLinks((ls) => ls.filter((_, j) => j !== i))}
                className="rounded-md p-1 text-muted-foreground/50 transition-colors hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <Button
          onClick={() => linksMut.mutate()}
          disabled={linksMut.isPending || links.some((l) => !l.label.trim() || !l.url.trim())}
          className="w-full"
          variant="outline"
        >
          {linksMut.isPending ? "Saving…" : "Save links"}
        </Button>
      </div>

      {/* Related communities */}
      <div className="space-y-4 rounded-lg bg-card/30 p-5 ring-1 ring-foreground/5">
        <h2 className="text-[11px] uppercase tracking-wider text-muted-foreground">
          Related communities <span className="normal-case text-muted-foreground/50">({relatedSlugs.length}/10)</span>
        </h2>

        <div className="flex gap-2">
          <Input
            value={relatedInput}
            onChange={(e) => setRelatedInput(e.target.value.toLowerCase().replace(/^n\//, ""))}
            placeholder="niche slug"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const s = relatedInput.trim();
                if (s && s !== slug && !relatedSlugs.includes(s) && relatedSlugs.length < 10) {
                  setRelatedSlugs((r) => [...r, s]);
                  setRelatedInput("");
                }
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const s = relatedInput.trim();
              if (s && s !== slug && !relatedSlugs.includes(s) && relatedSlugs.length < 10) {
                setRelatedSlugs((r) => [...r, s]);
                setRelatedInput("");
              }
            }}
            disabled={!relatedInput.trim() || relatedSlugs.length >= 10}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>

        {relatedSlugs.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {relatedSlugs.map((s) => (
              <span
                key={s}
                className="inline-flex items-center gap-1 rounded-full bg-foreground/5 px-2.5 py-1 text-xs text-foreground ring-1 ring-foreground/10"
              >
                n/{s}
                <button
                  type="button"
                  onClick={() => setRelatedSlugs((rs) => rs.filter((r) => r !== s))}
                  className="ml-0.5 text-muted-foreground hover:text-destructive"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        <Button
          onClick={() => relatedMut.mutate()}
          disabled={relatedMut.isPending}
          className="w-full"
          variant="outline"
        >
          {relatedMut.isPending ? "Saving…" : "Save related communities"}
        </Button>
      </div>

      {/* Danger zone */}
      <div className="space-y-4 rounded-lg bg-destructive/5 p-5 ring-1 ring-destructive/20">
        <h2 className="text-[11px] uppercase tracking-wider text-destructive/70">Danger zone</h2>
        <p className="text-xs text-muted-foreground">
          Deleting this niche is permanent and cannot be undone. All posts and membership will be lost.
        </p>
        <Field label={`Type "n/${slug}" to confirm`}>
          <Input
            value={confirmDelete}
            onChange={(e) => setConfirmDelete(e.target.value)}
            placeholder={`n/${slug}`}
          />
        </Field>
        <Button
          variant="destructive"
          onClick={() => deleteMut.mutate()}
          disabled={confirmDelete !== `n/${slug}` || deleteMut.isPending}
          className="w-full"
        >
          {deleteMut.isPending ? "Deleting…" : "Delete niche"}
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
