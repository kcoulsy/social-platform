import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";

import { api } from "@/lib/api";
import { nicheHue } from "@/lib/niche-color";
import { qk } from "@/lib/queries";
import type { Niche, NicheLink, NicheRelated, NicheRule } from "@/lib/types";

interface Props {
  niche: Niche;
}

export function NicheSidebar({ niche }: Props) {
  const hue = nicheHue(niche.slug, niche.badgeHue);

  const { data: rules } = useQuery({
    queryKey: qk.nicheRules(niche.slug),
    queryFn: () => api<NicheRule[]>(`/api/niches/${niche.slug}/rules`),
  });

  const { data: links } = useQuery({
    queryKey: qk.nicheLinks(niche.slug),
    queryFn: () => api<NicheLink[]>(`/api/niches/${niche.slug}/links`),
  });

  const { data: related } = useQuery({
    queryKey: qk.nicheRelated(niche.slug),
    queryFn: () => api<NicheRelated[]>(`/api/niches/${niche.slug}/related`),
  });

  return (
    <div className="space-y-3">
      {/* About card */}
      <div className="sticky top-20 space-y-3">
        <div className="overflow-hidden rounded-lg bg-card/30 ring-1 ring-foreground/5">
          <div
            className="h-12"
            style={{
              background: `linear-gradient(135deg, oklch(0.22 0.06 ${hue}) 0%, oklch(0.13 0.02 ${hue}) 60%, oklch(0.105 0 0) 100%)`,
            }}
          />
          <div className="px-4 py-3">
            <Link
              to="/n/$slug"
              params={{ slug: niche.slug }}
              className="text-sm font-semibold text-foreground hover:text-primary"
            >
              {niche.name}
            </Link>
            <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
              n/{niche.slug}
            </p>
            {niche.description && (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {niche.description}
              </p>
            )}
            <div className="mt-3 flex justify-between border-t border-border/40 pt-3 text-[11px] uppercase tracking-wider text-muted-foreground">
              <div>
                <p className="text-base font-semibold tabular-nums text-foreground">
                  {niche.memberCount.toLocaleString()}
                </p>
                <p>members</p>
              </div>
              <div className="text-right">
                <p className="text-base font-semibold tabular-nums text-foreground">
                  {niche.postCount.toLocaleString()}
                </p>
                <p>posts</p>
              </div>
            </div>
          </div>
        </div>

        {/* Links */}
        {links && links.length > 0 && (
          <div className="overflow-hidden rounded-lg bg-card/30 ring-1 ring-foreground/5">
            <div className="border-b border-border/40 px-4 py-2.5">
              <h3 className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Links
              </h3>
            </div>
            <ul className="divide-y divide-border/30 px-4">
              {links.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 py-2 text-xs text-primary hover:underline"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Rules */}
        {rules && rules.length > 0 && (
          <div className="overflow-hidden rounded-lg bg-card/30 ring-1 ring-foreground/5">
            <div className="border-b border-border/40 px-4 py-2.5">
              <h3 className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Rules
              </h3>
            </div>
            <ol className="divide-y divide-border/30">
              {rules.map((rule, i) => (
                <RuleItem key={rule.id} index={i + 1} rule={rule} />
              ))}
            </ol>
          </div>
        )}

        {/* Related communities */}
        {related && related.length > 0 && (
          <div className="overflow-hidden rounded-lg bg-card/30 ring-1 ring-foreground/5">
            <div className="border-b border-border/40 px-4 py-2.5">
              <h3 className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Related
              </h3>
            </div>
            <ul className="divide-y divide-border/30 px-4">
              {related.map((r) => (
                <RelatedItem key={r.id} niche={r} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function RuleItem({ index, rule }: { index: number; rule: NicheRule }) {
  return (
    <details className="group px-4 py-2.5">
      <summary className="flex cursor-pointer list-none items-start gap-2 text-xs text-foreground">
        <span
          className="mt-px shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground"
          aria-hidden
        >
          {index}.
        </span>
        <span className="font-medium">{rule.title}</span>
      </summary>
      {rule.body && (
        <p className="mt-1.5 pl-5 text-[11px] leading-relaxed text-muted-foreground">
          {rule.body}
        </p>
      )}
    </details>
  );
}

function RelatedItem({ niche }: { niche: NicheRelated }) {
  const hue = nicheHue(niche.slug, niche.badgeHue);
  return (
    <li>
      <Link
        to="/n/$slug"
        params={{ slug: niche.slug }}
        className="flex items-center gap-2 py-2 text-xs hover:text-foreground"
      >
        <span
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-sm text-[10px] font-bold"
          style={{
            backgroundColor: `oklch(0.22 0.05 ${hue})`,
            color: `oklch(0.85 0.12 ${hue})`,
          }}
        >
          {niche.name.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium text-foreground">
            n/{niche.name}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {niche.memberCount.toLocaleString()} members
          </span>
        </span>
      </Link>
    </li>
  );
}
