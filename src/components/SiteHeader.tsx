import { Link, useNavigate } from "@tanstack/react-router";
import { Bookmark, FileUp, LogOut, Sparkles } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import logoUrl from "@/assets/moodreel-logo.png";
import { Button } from "@/components/ui/button";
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
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-3">
        <Link to="/" className="flex min-h-11 items-center gap-2.5">
          <img src={logoUrl} alt="Reelmax logo" className="h-9 w-9 rounded-md object-contain" />
          <span className="font-display text-2xl leading-none text-foreground">Reelmax</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {!loading && user && (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/for-you">
                  <Sparkles className="h-4 w-4" />
                  <span className="hidden sm:inline">For you</span>
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to="/import">
                  <FileUp className="h-4 w-4" />
                  <span className="hidden sm:inline">Import</span>
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to="/watchlist">
                  <Bookmark className="h-4 w-4" />
                  <span className="hidden sm:inline">Watchlist</span>
                </Link>
              </Button>
              <Button variant="outline" size="sm" onClick={signOut}>
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </>
          )}
          {!loading && !user && (
            <Button asChild size="sm">
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
