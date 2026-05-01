import { Link } from "@tanstack/react-router";

interface Props {
  slug: string;
  name: string;
  iconUrl: string | null;
}

export function NicheBadge({ slug, name, iconUrl }: Props) {
  return (
    <Link
      to="/n/$slug"
      params={{ slug }}
      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      onClick={(e) => e.stopPropagation()}
    >
      {iconUrl ? (
        <img src={iconUrl} alt={name} className="h-4 w-4 rounded-full object-cover" />
      ) : (
        <div className="flex h-4 w-4 items-center justify-center rounded-full bg-muted text-[10px] font-bold">
          {name.charAt(0).toUpperCase()}
        </div>
      )}
      <span className="font-medium">n/{slug}</span>
    </Link>
  );
}
