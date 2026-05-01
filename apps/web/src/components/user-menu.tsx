import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@social-platform/ui/components/dropdown-menu";
import { Skeleton } from "@social-platform/ui/components/skeleton";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Settings, User } from "lucide-react";

import { UserAvatar } from "./user/UserAvatar";
import { authClient } from "@/lib/auth-client";

export default function UserMenu() {
  const navigate = useNavigate();
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return <Skeleton className="h-9 w-9" />;
  }

  if (!session) {
    return (
      <Link
        to="/login"
        className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Sign in
      </Link>
    );
  }

  const handle = session.user.handle ?? session.user.name;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="Open account menu"
            className="flex h-9 w-9 items-center justify-center transition-opacity hover:opacity-80"
          />
        }
      >
        <UserAvatar
          imageUrl={session.user.image ?? null}
          name={session.user.name}
          size="md"
          hueKey={handle}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="bg-popover ring-1 ring-foreground/10">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {session.user.email}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {session.user.handle && (
            <DropdownMenuItem
              onClick={() =>
                navigate({ to: "/u/$handle", params: { handle: session.user.handle! } })
              }
            >
              <User className="mr-2 h-3.5 w-3.5" /> Profile
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => navigate({ to: "/settings/profile" })}>
            <Settings className="mr-2 h-3.5 w-3.5" /> Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              authClient.signOut({
                fetchOptions: {
                  onSuccess: () => {
                    navigate({ to: "/" });
                  },
                },
              });
            }}
          >
            <LogOut className="mr-2 h-3.5 w-3.5" /> Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
