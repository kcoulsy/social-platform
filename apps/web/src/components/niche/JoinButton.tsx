import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { api } from "@/lib/api";
import { qk } from "@/lib/queries";

interface Props {
  slug: string;
  isMember: boolean;
}

export function JoinButton({ slug, isMember }: Props) {
  const qc = useQueryClient();

  const mut = useMutation({
    mutationFn: () =>
      api(`/api/niches/${slug}/${isMember ? "leave" : "join"}`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.niche(slug) });
      qc.invalidateQueries({ queryKey: qk.myNiches() });
      toast.success(isMember ? "Left niche" : "Joined niche");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Button
      variant={isMember ? "outline" : "default"}
      size="sm"
      onClick={() => mut.mutate()}
      disabled={mut.isPending}
    >
      {isMember ? "Leave" : "Join"}
    </Button>
  );
}
