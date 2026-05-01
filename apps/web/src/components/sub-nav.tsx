import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export interface SubNavTab {
  to: string;
  label: string;
  exact?: boolean;
  params?: Record<string, string>;
}

export function SubNav({ tabs, right }: { tabs: SubNavTab[]; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/50">
      <nav className="flex">
        {tabs.map((t) => (
          <Link
            key={t.to + (t.params ? JSON.stringify(t.params) : "")}
            to={t.to as never}
            params={t.params as never}
            activeOptions={{ exact: t.exact ?? false }}
            inactiveProps={{ className: "text-muted-foreground hover:text-foreground" }}
            activeProps={{
              className:
                "text-foreground after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-primary after:shadow-[0_0_8px_var(--primary)]",
            }}
            className="relative px-3 py-2 text-xs font-medium capitalize transition-colors"
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {right && <div className="pb-1">{right}</div>}
    </div>
  );
}
