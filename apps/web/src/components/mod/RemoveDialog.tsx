import { useState } from "react";
import { Button } from "@social-platform/ui/components/button";

interface Props {
  onConfirm: (reason: string) => void;
  onCancel: () => void;
  pending?: boolean;
  label?: string;
}

export function RemoveDialog({ onConfirm, onCancel, pending, label = "Remove" }: Props) {
  const [reason, setReason] = useState("");

  return (
    <div className="space-y-3 rounded-md bg-card p-4 shadow-xl ring-1 ring-foreground/15">
      <h3 className="text-sm font-medium text-foreground">{label}</h3>
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Reason (optional)"
        rows={2}
        maxLength={500}
        className="w-full resize-y rounded-md bg-card/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 ring-1 ring-foreground/10 transition-colors focus:outline-none focus:ring-primary/40"
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => onConfirm(reason)}
          disabled={pending}
        >
          {pending ? "Removing…" : label}
        </Button>
      </div>
    </div>
  );
}
