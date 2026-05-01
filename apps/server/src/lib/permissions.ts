import { db } from "@social-platform/db";
import { nicheMember } from "@social-platform/db/schema";
import { and, eq } from "drizzle-orm";
import type { SessionUser } from "./auth-helpers";

export const isSiteAdmin = (u: SessionUser | null) => u?.role === "admin";

export type NicheRole = "owner" | "moderator" | "member" | null;

export async function getNicheRole(nicheId: string, userId: string): Promise<NicheRole> {
  const row = await db.query.nicheMember.findFirst({
    where: and(eq(nicheMember.nicheId, nicheId), eq(nicheMember.userId, userId)),
    columns: { role: true },
  });
  return (row?.role ?? null) as NicheRole;
}

export async function canModerateNiche(user: SessionUser | null, nicheId: string): Promise<boolean> {
  if (!user) return false;
  if (isSiteAdmin(user)) return true;
  const role = await getNicheRole(nicheId, user.id);
  return role === "moderator" || role === "owner";
}

export async function canAdministerNiche(user: SessionUser | null, nicheId: string): Promise<boolean> {
  if (!user) return false;
  if (isSiteAdmin(user)) return true;
  const role = await getNicheRole(nicheId, user.id);
  return role === "owner";
}
