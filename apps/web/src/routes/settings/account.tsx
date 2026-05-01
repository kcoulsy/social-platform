import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
import { Label } from "@social-platform/ui/components/label";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/settings/account")({
  component: AccountSettingsComponent,
});

function AccountSettingsComponent() {
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changing, setChanging] = useState(false);

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword) return;
    setChanging(true);
    try {
      await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: false });
      toast.success("Password changed");
      setCurrentPassword("");
      setNewPassword("");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setChanging(false);
    }
  };

  const handleSignOutEverywhere = async () => {
    await authClient.signOut();
    navigate({ to: "/" });
    toast.success("Signed out from all devices");
  };

  if (!session) {
    return (
      <div className="container mx-auto max-w-lg px-4 py-8 text-center text-muted-foreground">
        Sign in to manage your account
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-lg px-4 py-8 space-y-6">
      <h1 className="text-xl font-bold">Account Settings</h1>

      <div className="rounded-lg border bg-card p-6 space-y-4">
        <h2 className="font-semibold">Change Password</h2>
        <div className="space-y-1">
          <Label htmlFor="current">Current Password</Label>
          <Input
            id="current"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="new">New Password</Label>
          <Input
            id="new"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <Button
          onClick={handlePasswordChange}
          disabled={!currentPassword || !newPassword || changing}
        >
          {changing ? "Changing…" : "Change Password"}
        </Button>
      </div>

      <div className="rounded-lg border bg-card p-6 space-y-4">
        <h2 className="font-semibold">Session Management</h2>
        <p className="text-sm text-muted-foreground">
          Sign out of all devices, including this one.
        </p>
        <Button variant="destructive" onClick={handleSignOutEverywhere}>
          Sign Out Everywhere
        </Button>
      </div>
    </div>
  );
}
