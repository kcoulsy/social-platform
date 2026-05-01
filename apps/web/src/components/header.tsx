import { Link, useLocation, useNavigate, useParams } from "@tanstack/react-router";
import { Menu, Plus, Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import { CommunityDrawerContent } from "./community-sidebar";
import UserMenu from "./user-menu";

export default function Header() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const params = useParams({ strict: false }) as { slug?: string };
  const [q, setQ] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) {
      navigate({ to: "/", search: { q: q.trim() } as Record<string, string> });
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-2 px-3 sm:gap-4 sm:px-4">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open communities"
            className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/" className="flex items-baseline gap-0.5">
            <span className="text-lg font-bold leading-none tracking-tight text-foreground">
              niche
            </span>
            <span className="text-lg font-bold leading-none text-primary">.</span>
          </Link>

          <form
            onSubmit={handleSearch}
            className="ml-2 flex max-w-md flex-1 items-center gap-2 rounded-md bg-card/60 px-3 py-1.5 ring-1 ring-foreground/10 transition-colors focus-within:ring-primary/40"
          >
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search communities, posts…"
              className="min-w-0 flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              to="/n/new"
              className="hidden h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create</span>
            </Link>
            <Link
              to="/n/new"
              aria-label="Create"
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:hidden"
            >
              <Plus className="h-4 w-4" />
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <aside
            role="dialog"
            aria-label="Communities"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-border bg-background pb-6 shadow-xl"
          >
            <div className="flex items-center justify-between px-3 py-3">
              <span className="text-lg font-bold tracking-tight"><span className="text-foreground">niche</span><span className="text-primary">.</span></span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-2">
              <CommunityDrawerContent
                activeSlug={params.slug}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
