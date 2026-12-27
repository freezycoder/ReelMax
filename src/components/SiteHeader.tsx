import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";

import logoUrl from "@/assets/moodreel-logo.png";
import { ThemeToggle } from "@/components/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export function SiteHeader() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background">
      <div className="mx-auto w-full max-w-6xl px-5 py-2">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="flex min-h-11 items-center gap-2.5">
            <img src={logoUrl} alt="Reelmax logo" className="h-8 w-8 object-contain" />
            <span className="font-display text-[1.65rem] leading-none text-foreground">
              Reelmax
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {!loading && !user && (
              <Link
                to="/auth"
                className="inline-flex min-h-11 items-center border border-foreground px-3 text-base hover:bg-secondary"
              >
                Sign in
              </Link>
            )}
            {!loading && user && (
              <button
                type="button"
                onClick={signOut}
                className="inline-flex min-h-11 items-center px-1 text-base hover:underline"
              >
                Sign out
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>

        {!loading && user && (
          <nav className="flex flex-wrap items-center gap-x-4">
            <Link
              to="/for-you"
              className="inline-flex min-h-11 items-center text-base hover:underline"
            >
              For you
            </Link>
            <Link
              to="/import"
              className="inline-flex min-h-11 items-center text-base hover:underline"
            >
              Import
            </Link>
            <Link
              to="/watchlist"
              className="inline-flex min-h-11 items-center text-base hover:underline"
            >
              Watchlist
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
