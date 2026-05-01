import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@social-platform/ui/components/button";
import { Input } from "@social-platform/ui/components/input";
import { Label } from "@social-platform/ui/components/label";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { uploadFile } from "@/lib/upload";
import { UserAvatar } from "@/components/user/UserAvatar";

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
      api("/api/me", { method: "PATCH", json: { handle: handle || undefined, bio: bio || null } }),
    onSuccess: () => {
      toast.success("Profile updated");
      authClient.session.reload?.();
    },
    onError: (e) => toast.error(e.message),
  });

  const handleAvatarUpload = async (file: File) => {
    setAvatarUploading(true);
    try {
      await uploadFile("avatar", file); // server kind: "avatar"
      await authClient.session.reload?.();
      toast.success("Avatar updated");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setAvatarUploading(false);
    }
  };

  if (!session) {
    return (
      <div className="container mx-auto max-w-lg px-4 py-8 text-center text-muted-foreground">
        Sign in to edit your profile
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-6 text-xl font-bold">Profile Settings</h1>
      <div className="space-y-6 rounded-lg border bg-card p-6">
        <div className="flex items-center gap-4">
          <UserAvatar imageUrl={session.user.image ?? null} name={session.user.name} size="lg" />
          <div>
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
              {avatarUploading ? "Uploading…" : "Change Avatar"}
            </Button>
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="handle">Handle</Label>
          <Input
            id="handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value.toLowerCase())}
            placeholder="your-handle"
            maxLength={20}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="bio">Bio</Label>
          <textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell us about yourself"
            rows={3}
            maxLength={500}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <Button
          onClick={() => updateMut.mutate()}
          disabled={updateMut.isPending}
          className="w-full"
        >
          {updateMut.isPending ? "Saving…" : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
