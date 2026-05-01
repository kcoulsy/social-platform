import { Link } from "@tanstack/react-router";

import { authClient } from "@/lib/auth-client";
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

  return (
    <div className="rounded-lg border bg-card">
      {niche.bannerUrl && (
        <img
          src={niche.bannerUrl}
          alt=""
          className="h-28 w-full rounded-t-lg object-cover"
        />
      )}
      <div className="flex items-start gap-3 p-4">
        {niche.iconUrl ? (
          <img
            src={niche.iconUrl}
            alt={niche.name}
            className="h-12 w-12 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-xl font-bold">
            {niche.name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold">{niche.name}</h1>
              <p className="text-sm text-muted-foreground">n/{niche.slug}</p>
            </div>
            <div className="flex items-center gap-2">
              {session && <JoinButton slug={niche.slug} isMember={isMember} />}
              {session && (
                <Link
                  to="/n/$slug/submit"
                  params={{ slug: niche.slug }}
                  className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Post
                </Link>
              )}
              {(niche.viewerRole === "moderator" || niche.viewerRole === "owner") && (
                <Link
                  to="/mod/$slug"
                  params={{ slug: niche.slug }}
                  className="rounded-md border px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
                >
                  Mod
                </Link>
              )}
            </div>
          </div>
          {niche.description && (
            <p className="mt-1 text-sm text-muted-foreground">{niche.description}</p>
          )}
          <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
            <span>{niche.memberCount.toLocaleString()} members</span>
            <span>{niche.postCount.toLocaleString()} posts</span>
          </div>
        </div>
      </div>
    </div>
  );
}
