import { createFileRoute, Link } from "@tanstack/react-router";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboardComponent,
});

function AdminDashboardComponent() {
  const { data: session } = authClient.useSession();

  if (!session || session.user.role !== "admin") {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-8 text-center text-muted-foreground">
        Not authorized
      </div>
    );
  }

  const cards = [
    { to: "/admin/users", label: "Users", desc: "Search, ban, and manage users" },
    { to: "/admin/niches", label: "Niches", desc: "List and delete niches" },
    { to: "/admin/audit", label: "Audit Log", desc: "View all moderation actions" },
  ] as const;

  return (
    <div className="container mx-auto max-w-3xl px-4 py-4 space-y-4">
      <h1 className="text-xl font-bold">Admin Panel</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="rounded-lg border bg-card p-4 hover:bg-muted"
          >
            <h2 className="font-semibold">{c.label}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{c.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
