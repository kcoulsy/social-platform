import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
import { authClient } from "@/lib/auth-client";
import { SubNav } from "@/components/sub-nav";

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
      await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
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
      <div className="py-16 text-center">
        <p className="text-xs text-muted-foreground">Sign in to manage your account.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Manage your account and security.
        </p>
      </div>

      <SubNav
        tabs={[
          { to: "/settings/profile", label: "Profile" },
          { to: "/settings/account", label: "Account" },
        ]}
      />

      <section className="space-y-4">
        <SectionTitle>Change password</SectionTitle>
        <Field label="Current password">
          <Input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </Field>
        <Field label="New password">
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </Field>
        <div className="pt-2">
          <Button
            onClick={handlePasswordChange}
            disabled={!currentPassword || !newPassword || changing}
          >
            {changing ? "Changing…" : "Change password"}
          </Button>
        </div>
      </section>

      <section className="space-y-3 border-t border-border/40 pt-6">
        <SectionTitle>Session management</SectionTitle>
        <p className="text-xs text-muted-foreground">
          Revoke every active session, including this device.
        </p>
        <Button variant="destructive" onClick={handleSignOutEverywhere}>
          Sign out everywhere
        </Button>
      </section>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
      {children}
    </h2>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5 border-b border-border/30 py-3">
      <label className="block text-[11px] uppercase tracking-wider text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}
