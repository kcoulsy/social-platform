import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Layers, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { SubNav } from "@/components/sub-nav";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboardComponent,
});

function AdminDashboardComponent() {
  const { data: session } = authClient.useSession();

  if (!session || session.user.role !== "admin") {
    return (
      <div className="py-16 text-center">
        <p className="text-xs text-muted-foreground">Not authorized.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminHeader />
      <SubNav
        tabs={[
          { to: "/admin", label: "Overview", exact: true },
          { to: "/admin/users", label: "Users" },
          { to: "/admin/niches", label: "Niches" },
          { to: "/admin/audit", label: "Audit" },
        ]}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminCard to="/admin/users" icon={Users} label="Users" desc="Search, ban, manage" />
        <AdminCard to="/admin/niches" icon={Layers} label="Niches" desc="List and delete" />
        <AdminCard to="/admin/audit" icon={FileText} label="Audit" desc="All moderation actions" />
      </div>
    </div>
  );
}

export function AdminHeader() {
  return (
    <div className="flex items-baseline justify-between border-b border-border/40 pb-3">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        Admin
      </h1>
      <span className="font-mono text-xs text-muted-foreground">site control</span>
    </div>
  );
}

function AdminCard({
  to,
  icon: Icon,
  label,
  desc,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  desc: string;
}) {
  return (
    <Link
      to={to as never}
      className="group flex items-start gap-3 rounded-md bg-card/30 p-4 ring-1 ring-foreground/5 transition-colors hover:bg-card/60 hover:ring-foreground/15"
    >
      <Icon className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary" />
      <div>
        <h2 className="text-sm font-medium text-foreground">{label}</h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{desc}</p>
      </div>
    </Link>
  );
}
