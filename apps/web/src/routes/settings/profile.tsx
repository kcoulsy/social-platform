import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { uploadFile } from "@/lib/upload";
import { UserAvatar } from "@/components/user/UserAvatar";
import { SubNav } from "@/components/sub-nav";

export const Route = createFileRoute("/settings/profile")({
  component: ProfileSettingsComponent,
});

function ProfileSettingsComponent() {
  const { data: session } = authClient.useSession();
  const fileRef = useRef<HTMLInputElement>(null);
  const [handle, setHandle] = useState(session?.user?.handle ?? "");
  const [bio, setBio] = useState(session?.user?.bio ?? "");
  const [avatarUploading, setAvatarUploading] = useState(false);

  const updateMut = useMutation({
    mutationFn: () =>
      api("/api/me", {
        method: "PATCH",
        json: { handle: handle || undefined, bio: bio || null },
      }),
    onSuccess: () => {
      toast.success("Profile updated");
      authClient.getSession({ fetchOptions: { cache: "no-store" } });
    },
    onError: (e) => toast.error(e.message),
  });

  const handleAvatarUpload = async (file: File) => {
    setAvatarUploading(true);
    try {
      await uploadFile("avatar", file);
      await authClient.getSession({ fetchOptions: { cache: "no-store" } });
      toast.success("Avatar updated");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setAvatarUploading(false);
    }
  };

  if (!session) {
    return (
      <div className="py-16 text-center">
        <p className="text-xs text-muted-foreground">Sign in to edit your profile.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          How you appear to other people on the platform.
        </p>
      </div>

      <SubNav
        tabs={[
          { to: "/settings/profile", label: "Profile" },
          { to: "/settings/account", label: "Account" },
        ]}
      />

      <section className="space-y-4">
        <div className="flex items-center gap-4 border-b border-border/30 py-3">
          <UserAvatar
            imageUrl={session.user.image ?? null}
            name={session.user.name}
            size="lg"
            hueKey={session.user.handle ?? session.user.name}
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleAvatarUpload(file);
            }}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
            disabled={avatarUploading}
          >
            {avatarUploading ? "Uploading…" : "Change avatar"}
          </Button>
        </div>

        <Field label="Handle">
          <Input
            value={handle}
            onChange={(e) => setHandle(e.target.value.toLowerCase())}
            placeholder="your-handle"
            maxLength={20}
          />
        </Field>

        <Field label="Bio">
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell us about yourself"
            rows={3}
            maxLength={500}
            className="w-full resize-y rounded-md bg-card/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 ring-1 ring-foreground/10 transition-colors focus:outline-none focus:ring-primary/40"
          />
        </Field>

        <div className="pt-2">
          <Button onClick={() => updateMut.mutate()} disabled={updateMut.isPending}>
            {updateMut.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </section>
    </div>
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
