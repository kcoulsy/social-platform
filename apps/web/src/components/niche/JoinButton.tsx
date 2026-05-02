import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";

interface Props {
  slug: string;
  isMember: boolean;
}

export function JoinButton({ slug, isMember }: Props) {
  const qc = useQueryClient();
  const [hover, setHover] = useState(false);

  const mut = useMutation({
    mutationFn: () =>
      api(`/api/niches/${slug}/${isMember ? "leave" : "join"}`, { method: isMember ? "DELETE" : "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.niche(slug) });
      qc.invalidateQueries({ queryKey: qk.myNiches() });
      toast.success(isMember ? "Left niche" : "Joined niche");
    },
    onError: (e) => toast.error(e.message),
  });

  if (isMember) {
    return (
      <button
        type="button"
        onClick={() => mut.mutate()}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        disabled={mut.isPending}
        className={`inline-flex h-7 min-w-[68px] items-center justify-center gap-1 rounded-md px-2.5 text-xs font-medium ring-1 transition-colors ${
          hover
            ? "bg-destructive/10 text-destructive ring-destructive/40"
            : "bg-transparent text-foreground ring-foreground/15"
        } disabled:opacity-50`}
      >
        {hover ? "Leave" : (
          <>
            <Check className="h-3 w-3" /> Joined
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => mut.mutate()}
      disabled={mut.isPending}
      className="inline-flex h-7 min-w-[68px] items-center justify-center gap-1 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
    >
      <Plus className="h-3 w-3" /> Join
    </button>
  );
}
