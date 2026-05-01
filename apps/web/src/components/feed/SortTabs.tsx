import { LayoutGrid, List } from "lucide-react";

export type FeedView = "list" | "card";

interface Props {
  sort: "new" | "top";
  range: "day" | "week" | "month" | "all";
  view: FeedView;
  onSort: (s: "new" | "top") => void;
  onRange: (r: "day" | "week" | "month" | "all") => void;
  onView: (v: FeedView) => void;
}

export function SortTabs({ sort, range, view, onSort, onRange, onView }: Props) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/50">
      <div className="flex">
        {(["new", "top"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onSort(s)}
            className={`relative px-3 py-2 text-xs font-medium capitalize transition-colors ${
              sort === s
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {s}
            {sort === s && (
              <span
                aria-hidden
                className="absolute inset-x-0 -bottom-px h-px bg-primary shadow-[0_0_8px_var(--primary)]"
              />
            )}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 pb-1.5">
        {sort === "top" && (
          <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-muted-foreground">
            <span>Range</span>
            {(["day", "week", "month", "all"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onRange(r)}
                className={`px-1.5 py-0.5 transition-colors ${
                  range === r
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center rounded-md ring-1 ring-foreground/10">
          <button
            type="button"
            onClick={() => onView("list")}
            aria-label="List view"
            aria-pressed={view === "list"}
            title="List view"
            className={`inline-flex h-7 w-7 items-center justify-center rounded-l-md transition-colors ${
              view === "list"
                ? "bg-foreground/10 text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onView("card")}
            aria-label="Card view"
            aria-pressed={view === "card"}
            title="Card view"
            className={`inline-flex h-7 w-7 items-center justify-center rounded-r-md transition-colors ${
              view === "card"
                ? "bg-foreground/10 text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
