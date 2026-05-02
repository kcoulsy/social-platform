import { Link } from "@tanstack/react-router";
import { Shield } from "lucide-react";
import type { CSSProperties } from "react";

import { authClient } from "@/lib/auth-client";
import { nicheHue } from "@/lib/niche-color";
import type { Niche } from "@/lib/types";
import { JoinButton } from "./JoinButton";

interface Props {
  niche: Niche;
}

export function NicheHeader({ niche }: Props) {
  const { data: session } = authClient.useSession();
  const isMember =
    niche.viewerRole === "owner" ||
    niche.viewerRole === "moderator" ||
    niche.viewerRole === "member";
  const isMod = niche.viewerRole === "moderator" || niche.viewerRole === "owner";

  const hue = nicheHue(niche.slug, niche.badgeHue);
  const style = { "--niche-hue": hue } as CSSProperties & { "--niche-hue": number };

  return (
    <div className="overflow-hidden rounded-lg bg-card/30 ring-1 ring-foreground/5" style={style}>
      <div
        className="relative h-32 w-full overflow-hidden"
        style={{
          background: `linear-gradient(135deg, oklch(0.22 0.06 ${hue}) 0%, oklch(0.13 0.02 ${hue}) 60%, oklch(0.105 0 0) 100%)`,
        }}
      >
        {niche.bannerUrl && (
          <img
            src={niche.bannerUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-60 mix-blend-luminosity"
          />
        )}
        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-background/80 to-transparent" />
      </div>

      <div className="flex flex-wrap items-start gap-4 px-5 py-4">
        <div
          className="-mt-10 flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-card text-2xl font-bold ring-1 ring-foreground/15"
          style={{
            color: `oklch(0.85 0.14 ${hue})`,
            background: `linear-gradient(135deg, oklch(0.18 0.05 ${hue}), oklch(0.12 0.02 ${hue}))`,
          }}
        >
          {niche.iconUrl ? (
            <img src={niche.iconUrl} alt={niche.name} className="h-full w-full object-cover" />
          ) : (
            niche.name.charAt(0).toUpperCase()
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-foreground">
            {niche.name}
          </h1>
          <p className="mt-0.5 text-xs font-mono text-muted-foreground">n/{niche.slug}</p>
          {niche.description && (
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
              {niche.description}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] uppercase tracking-wider text-muted-foreground">
            <span>
              <span className="text-foreground">{niche.memberCount.toLocaleString()}</span> members
            </span>
            <span>
              <span className="text-foreground">{niche.postCount.toLocaleString()}</span> posts
            </span>
            {niche.isNsfw && (
              <span className="text-destructive">NSFW</span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end pb-1">
          {session && <JoinButton slug={niche.slug} isMember={isMember} />}
          {session && (
            <Link
              to="/n/$slug/submit"
              params={{ slug: niche.slug }}
              className="inline-flex h-7 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              New post
            </Link>
          )}
          {isMod && (
            <Link
              to="/mod/$slug"
              params={{ slug: niche.slug }}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs text-muted-foreground ring-1 ring-foreground/10 transition-colors hover:text-foreground"
            >
              <Shield className="h-3 w-3" />
              Mod
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
