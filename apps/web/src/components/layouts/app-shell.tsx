import { useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { CommunitySidebar } from "../community-sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const params = useParams({ strict: false }) as { slug?: string };
  return (
    <div className="mx-auto flex w-full max-w-[1400px] gap-6 px-3 py-6 sm:px-4">
      <CommunitySidebar activeSlug={params.slug} />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
