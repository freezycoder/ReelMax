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
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-3">
        <Link to="/" className="flex items-center gap-2.5">
          <img src={logoUrl} alt="Reelmax logo" className="h-9 w-9 rounded-lg object-contain" />
          <span className="text-2xl leading-none text-gold">Reelmax</span>
        </Link>

        <nav className="flex items-center gap-2">
          {!loading && user && (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/for-you">
                  <Sparkles className="mr-1.5 h-4 w-4" /> For you
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to="/import">
                  <FileUp className="mr-1.5 h-4 w-4" /> Import
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to="/watchlist">
                  <Bookmark className="mr-1.5 h-4 w-4" /> Watchlist
                </Link>
              </Button>
              <Button variant="outline" size="sm" onClick={signOut}>
                <LogOut className="mr-1.5 h-4 w-4" /> Sign out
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
