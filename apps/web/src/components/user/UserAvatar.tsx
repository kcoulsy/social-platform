interface Props {
  imageUrl: string | null;
  name: string;
  size?: "sm" | "md" | "lg";
}

const sizeClass = { sm: "h-6 w-6 text-xs", md: "h-8 w-8 text-sm", lg: "h-12 w-12 text-lg" };

export function UserAvatar({ imageUrl, name, size = "md" }: Props) {
  const cls = sizeClass[size];
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className={`${cls} rounded-full object-cover`}
      />
    );
  }
  return (
    <div
      className={`${cls} flex items-center justify-center rounded-full bg-muted font-medium text-muted-foreground`}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}
