import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Compass, Flame, Home, Plus, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import type { Niche, PageMeta } from "@/lib/types";
import { hueFromSlug } from "@/lib/niche-color";

interface CommunitySidebarProps {
  activeSlug?: string;
  onNavigate?: () => void;
}

function CommunityNav({ activeSlug, onNavigate }: CommunitySidebarProps) {
  const { data, isLoading } = useQuery<PageMeta<Niche>>({
    queryKey: qk.niches(""),
    queryFn: () => api<PageMeta<Niche>>("/api/niches?limit=20"),
    staleTime: 5 * 60 * 1000,
  });

  const items = data?.items ?? [];

  return (
    <>
      <SectionLabel>Browse</SectionLabel>
      <nav className="mb-6 flex flex-col">
        <PinnedLink to="/" exact icon={<Home className="h-3.5 w-3.5" />} label="Home" onNavigate={onNavigate} />
        <PinnedLink to="/" icon={<Flame className="h-3.5 w-3.5" />} label="Popular" onNavigate={onNavigate} />
        <PinnedLink to="/" icon={<TrendingUp className="h-3.5 w-3.5" />} label="Trending" onNavigate={onNavigate} />
        <PinnedLink
          to="/n/new"
          icon={<Plus className="h-3.5 w-3.5" />}
          label="Create niche"
          onNavigate={onNavigate}
        />
      </nav>

      <SectionLabel>
        <span className="flex items-center gap-1.5">
          <Compass className="h-3 w-3" />
          Communities
        </span>
      </SectionLabel>

      <nav className="flex flex-col">
        {isLoading && items.length === 0 ? (
          <div className="px-4 py-1.5 text-xs text-muted-foreground/60">Loading…</div>
        ) : null}

        {items.map((n) => (
          <NicheLink
            key={n.id}
            slug={n.slug}
            name={n.name}
            active={activeSlug === n.slug}
            onNavigate={onNavigate}
          />
        ))}

        {!isLoading && items.length === 0 ? (
          <div className="px-4 py-1.5 text-xs text-muted-foreground/60">No communities yet.</div>
        ) : null}
      </nav>
    </>
  );
}

export function CommunitySidebar({ activeSlug }: { activeSlug?: string }) {
  return (
    <aside className="hidden w-60 shrink-0 md:block">
      <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-8">
        <CommunityNav activeSlug={activeSlug} />
      </div>
    </aside>
  );
}

export function CommunityDrawerContent({
  activeSlug,
  onNavigate,
}: {
  activeSlug?: string;
  onNavigate?: () => void;
}) {
  return <CommunityNav activeSlug={activeSlug} onNavigate={onNavigate} />;
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="mb-3 px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
      {children}
    </div>
  );
}

interface PinnedLinkProps {
  to: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
  onNavigate?: () => void;
}

function PinnedLink({ to, label, icon, onNavigate }: PinnedLinkProps) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      activeOptions={{ exact: true }}
      activeProps={{ className: "text-foreground" }}
      className="group relative flex items-center gap-2.5 py-2 pl-4 pr-2 text-sm text-muted-foreground transition-all duration-200 hover:text-foreground"
    >
      <span aria-hidden className="text-muted-foreground/70 transition-colors group-hover:text-foreground">
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate transition-transform duration-200 group-hover:translate-x-0.5">
        {label}
      </span>
    </Link>
  );
}

function NicheLink({
  slug,
  name,
  active,
  onNavigate,
}: {
  slug: string;
  name: string;
  active: boolean;
  onNavigate?: () => void;
}) {
  const hue = hueFromSlug(slug);
  return (
    <Link
      to="/n/$slug"
      params={{ slug }}
      onClick={onNavigate}
      title={`n/${slug}`}
      className={`group relative flex items-center gap-3 py-2 pl-4 pr-2 transition-all duration-200 ${
        active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {/* Left edge accent — glowing bar when active, hairline on hover */}
      <span
        aria-hidden
        className={`absolute left-0 top-1/2 -translate-y-1/2 rounded-r-sm transition-all duration-300 ${
          active
            ? "h-7 w-[3px] bg-primary shadow-[0_0_12px_var(--primary)]"
            : "h-3 w-px bg-border group-hover:h-5 group-hover:bg-foreground/40"
        }`}
      />

      {/* Tiny color dot keyed to niche hue */}
      <span
        aria-hidden
        className="h-1.5 w-1.5 shrink-0 rounded-full ring-1 ring-foreground/10"
        style={{ backgroundColor: `oklch(0.55 0.12 ${hue})` }}
      />

      <span
        className={`min-w-0 flex-1 truncate text-sm transition-transform duration-200 group-hover:translate-x-0.5 ${
          active ? "font-semibold text-foreground" : ""
        }`}
      >
        n/{name}
      </span>

      <span
        aria-hidden
        className={`font-mono text-xs leading-none transition-all duration-200 ${
          active
            ? "translate-x-0 text-primary opacity-100"
            : "-translate-x-1 text-foreground/50 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
        }`}
      >
        ▸
      </span>
    </Link>
  );
}
