import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@social-platform/ui/components/dropdown-menu";
import { Button } from "@social-platform/ui/components/button";
import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import { authClient } from "@/lib/auth-client";
import { RemoveDialog } from "./RemoveDialog";

interface Props {
  postId: string;
  nicheSlug: string;
  viewerNicheRole?: "owner" | "moderator" | "member" | null;
  postStatus: string;
  locked: boolean;
  pinned: boolean;
}

export function ModActionMenu({
  postId,
  nicheSlug,
  viewerNicheRole,
  postStatus,
  locked,
  pinned,
}: Props) {
  const { data: session } = authClient.useSession();
  const qc = useQueryClient();
  const [showRemove, setShowRemove] = useState(false);

  const canMod =
    session?.user?.role === "admin" ||
    viewerNicheRole === "moderator" ||
    viewerNicheRole === "owner";

  const removeMut = useMutation({
    mutationFn: (reason: string) =>
      api(`/api/n/${nicheSlug}/mod/posts/${postId}/remove`, {
        method: "POST",
        json: { reason },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.post(postId) });
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["niche-feed"] });
      toast.success("Post removed");
      setShowRemove(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const actionMut = useMutation({
    mutationFn: (action: string) =>
      api(`/api/n/${nicheSlug}/mod/posts/${postId}/${action}`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.post(postId) });
      toast.success("Done");
    },
    onError: (e) => toast.error(e.message),
  });

  if (!canMod) return null;

  return (
    <div className="relative">
      {showRemove && (
        <RemoveDialog
          onConfirm={(reason) => removeMut.mutate(reason)}
          onCancel={() => setShowRemove(false)}
          pending={removeMut.isPending}
        />
      )}

      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="bg-card">
          {postStatus === "published" && (
            <DropdownMenuItem onClick={() => setShowRemove(true)}>
              Remove post
            </DropdownMenuItem>
          )}
          {postStatus === "removed" && (
            <DropdownMenuItem onClick={() => actionMut.mutate("restore")}>
              Restore post
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => actionMut.mutate(locked ? "unlock" : "lock")}>
            {locked ? "Unlock" : "Lock"} post
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => actionMut.mutate(pinned ? "unpin" : "pin")}>
            {pinned ? "Unpin" : "Pin"} post
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
