interface Props {
  sort: "new" | "top";
  range: "day" | "week" | "month" | "all";
  onSort: (s: "new" | "top") => void;
  onRange: (r: "day" | "week" | "month" | "all") => void;
}

export function SortTabs({ sort, range, onSort, onRange }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-md border">
        {(["new", "top"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onSort(s)}
            className={`px-3 py-1.5 text-sm capitalize first:rounded-l-md last:rounded-r-md ${
              sort === s
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {sort === "top" && (
        <div className="flex rounded-md border">
          {(["day", "week", "month", "all"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onRange(r)}
              className={`px-3 py-1.5 text-sm capitalize first:rounded-l-md last:rounded-r-md ${
                range === r
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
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
