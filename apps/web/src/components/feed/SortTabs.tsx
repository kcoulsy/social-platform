interface Props {
  sort: "new" | "top";
  range: "day" | "week" | "month" | "all";
  onSort: (s: "new" | "top") => void;
  onRange: (r: "day" | "week" | "month" | "all") => void;
}

export function SortTabs({ sort, range, onSort, onRange }: Props) {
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

      {sort === "top" && (
        <div className="flex items-center gap-1 pb-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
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
    </div>
  );
}
