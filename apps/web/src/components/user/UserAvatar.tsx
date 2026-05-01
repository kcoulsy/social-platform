import { hueFromSlug } from "@/lib/niche-color";

interface Props {
  imageUrl: string | null;
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  hueKey?: string;
}

const sizeClass = {
  sm: "h-6 w-6 text-[10px]",
  md: "h-8 w-8 text-xs",
  lg: "h-12 w-12 text-base",
  xl: "h-20 w-20 text-2xl",
};

export function UserAvatar({ imageUrl, name, size = "md", hueKey }: Props) {
  const cls = sizeClass[size];
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className={`${cls} rounded-full object-cover ring-1 ring-foreground/10`}
      />
    );
  }
  const hue = hueFromSlug(hueKey ?? name);
  return (
    <div
      className={`${cls} flex shrink-0 items-center justify-center rounded-full font-bold ring-1 ring-foreground/10`}
      style={{
        background: `linear-gradient(135deg, oklch(0.22 0.06 ${hue}), oklch(0.13 0.02 ${hue}))`,
        color: `oklch(0.85 0.14 ${hue})`,
      }}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}
