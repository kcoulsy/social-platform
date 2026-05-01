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
    <div className="space-y-3 rounded-lg border bg-card p-4 shadow-lg">
      <h3 className="font-semibold">{label}</h3>
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Reason (optional)"
        rows={2}
        maxLength={500}
        className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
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
