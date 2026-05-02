import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import { RichTextEditor } from "@/components/ui/RichTextEditor";

interface Props {
  postId: string;
  parentCommentId?: string;
  onDone?: () => void;
  placeholder?: string;
}

export function CommentComposer({ postId, parentCommentId, onDone, placeholder }: Props) {
  const [body, setBody] = useState("");
  const qc = useQueryClient();

  const mut = useMutation({
    mutationFn: () =>
      api(`/api/posts/${postId}/comments`, {
        method: "POST",
        json: { body, parentCommentId: parentCommentId ?? null },
      }),
    onSuccess: () => {
      setBody("");
      toast.success("Comment posted");
      qc.invalidateQueries({ queryKey: qk.comments(postId, "new") });
      qc.invalidateQueries({ queryKey: qk.comments(postId, "top") });
      onDone?.();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-2">
      <RichTextEditor
        value={body}
        onChange={setBody}
        placeholder={placeholder ?? "What are your thoughts?"}
        maxLength={10000}
        minRows={3}
      />
      <div className="flex items-center justify-end gap-2">
        {onDone && (
          <Button variant="ghost" size="sm" onClick={onDone}>
            Cancel
          </Button>
        )}
        <Button
          size="sm"
          onClick={() => mut.mutate()}
          disabled={!body.trim() || mut.isPending}
        >
          {mut.isPending ? "Posting…" : "Comment"}
        </Button>
      </div>
    </div>
  );
}
