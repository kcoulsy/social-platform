import { Link } from "@tanstack/react-router";

import { nicheHue } from "@/lib/niche-color";

interface Props {
  slug: string;
  name: string;
  iconUrl?: string | null;
  badgeHue?: number | null;
}

export function NicheBadge({ slug, name, badgeHue }: Props) {
  const hue = nicheHue(slug, badgeHue);
  return (
    <Link
      to="/n/$slug"
      params={{ slug }}
      onClick={(e) => e.stopPropagation()}
      title={`n/${slug}`}
      className="inline-flex items-center rounded-sm px-1.5 py-0.5 text-[11px] font-semibold tracking-tight ring-1 ring-foreground/10 transition-opacity hover:opacity-90"
      style={{
        backgroundColor: `oklch(0.22 0.05 ${hue})`,
        color: `oklch(0.85 0.12 ${hue})`,
      }}
    >
      n/{name}
    </Link>
  );
}
