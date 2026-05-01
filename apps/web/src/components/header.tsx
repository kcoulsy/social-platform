import { Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";

import UserMenu from "./user-menu";

export default function Header() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) {
      navigate({ to: "/", search: { q: q.trim() } as Record<string, string> });
    }
  };

  return (
    <div>
      <div className="flex flex-row items-center justify-between gap-2 px-3 py-2">
        <div className="flex items-center gap-4">
          <Link to="/" className="text-lg font-bold tracking-tight">
            social
          </Link>
          <Link to="/" className="hidden text-sm text-muted-foreground hover:text-foreground sm:block">
            Home
          </Link>
          <Link to="/n/new" className="hidden text-sm text-muted-foreground hover:text-foreground sm:block">
            Create Niche
          </Link>
        </div>

        <form onSubmit={handleSearch} className="flex max-w-xs flex-1 items-center gap-1 rounded-md border bg-muted/50 px-2 py-1">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search niches…"
            className="min-w-0 flex-1 bg-transparent text-sm focus:outline-none"
          />
        </form>

        <div className="flex items-center gap-2">
          <Link
            to="/settings/profile"
            className="hidden text-sm text-muted-foreground hover:text-foreground sm:block"
          >
            Settings
          </Link>
          <UserMenu />
        </div>
      </div>
      <hr className="border-border" />
    </div>
  );
}
