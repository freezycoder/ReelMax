import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Clock, History, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteHeader } from "@/components/SiteHeader";
import { MovieCard } from "@/components/MovieCard";
import { AntiFilterPicker, useAntiFilters } from "@/components/AntiFilters";
import { TasteTailor } from "@/components/TasteTailor";
import { ratingLabel } from "@/components/StarRating";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { addToWatchlist, fetchWatchlist, removeFromWatchlist } from "@/lib/watchlist";
import { buildTaste, clearRating, fetchRatings, rateMovie } from "@/lib/ratings";
import {
  GENRES,
  MEDIA_KINDS,
  TIME_OPTIONS,
  type MediaKind,
  type Recommendation,
} from "@/lib/moods";
import { recommendMovies } from "@/lib/movies.functions";

export const Route = createFileRoute("/_authenticated/for-you")({
  head: () => ({
    meta: [
      { title: "From your history — Reelmax picks based on what you've watched" },
      {
        name: "description",
        content:
          "No mood, no genre picking. Reelmax reads your imported Letterboxd history and your stars, then finds films that fit the time you have.",
      },
      { property: "og:title", content: "From your history — Reelmax" },
      {
        property: "og:description",
        content: "Recommendations driven purely by your watch history and the time you've got.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForYou,
});

function ForYou() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [time, setTime] = useState<number>(400);
  const [kind, setKind] = useState<MediaKind>("movie");
  const { tags: antiTags, toggle: toggleAnti } = useAntiFilters();
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const ratingsQuery = useQuery({ queryKey: ["ratings"], queryFn: fetchRatings, enabled: !!user });
  const watchlistQuery = useQuery({
    queryKey: ["watchlist"],
    queryFn: fetchWatchlist,
    enabled: !!user,
  });

  const rows = ratingsQuery.data ?? [];
  const taste = buildTaste(rows);
  const imported = rows.filter((r) => r.source === "letterboxd").length;
  const myRatings = new Map(rows.map((r) => [r.movie_id, r]));
  const savedIds = new Set((watchlistQuery.data ?? []).map((r) => r.movie_id));

  const favorites = rows
    .filter((r) => (r.rating ?? 0) >= 4)
    .slice(0, 12)
    .map((r) => r.movie_id);

  const topGenres = Object.entries(taste.byGenre)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .filter(([, v]) => v > 0.05)
    .map(([id]) => GENRES.find((g) => g.id === Number(id))?.name)
    .filter(Boolean) as string[];

  const recommend = useServerFn(recommendMovies);
  const mutation = useMutation({
    mutationFn: () =>
      recommend({
        data: {
          mood: null,
          genres: [],
          maxRuntime: time,
          intensity: 3,
          tasteOnly: true,
          taste: taste.byGenre,
          favorites,
          exclude: taste.seen,
          excludeTags: antiTags,
          kind,
        },
      }),
    onSuccess: () =>
      requestAnimationFrame(() =>
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      ),
  });

  const rate = useMutation({
    mutationFn: async (v: { movie: Recommendation; rating: number | null }) => {
      if (!user) throw new Error("not signed in");
      if (v.rating === null) await clearRating(v.movie.id);
      else await rateMovie({ userId: user.id, movie: v.movie, rating: v.rating });
      return v.rating;
    },
    onSuccess: (rating) => {
      toast.success(
        rating === null ? "Rating cleared" : `Noted — ${ratingLabel(rating)?.toLowerCase()}.`,
      );
      queryClient.invalidateQueries({ queryKey: ["ratings"] });
    },
    onError: () => toast.error("Couldn't save that rating"),
  });

  const saveToggle = useMutation({
    mutationFn: async (movie: Recommendation) => {
      if (!user) throw new Error("not signed in");
      if (savedIds.has(movie.id)) await removeFromWatchlist(movie.id);
      else await addToWatchlist(user.id, movie);
      return savedIds.has(movie.id);
    },
    onSuccess: (wasSaved) => {
      toast.success(wasSaved ? "Removed from your watchlist" : "Saved to your watchlist");
      queryClient.invalidateQueries({ queryKey: ["watchlist"] });
    },
    onError: () => toast.error("Couldn't update your watchlist"),
  });

  const results = mutation.data?.results ?? [];
  const enoughHistory = taste.rated >= 3;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-5 pb-28 pt-12 md:pt-16">
        <header className="rise-in text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            <History className="h-3.5 w-3.5 text-primary" />
            History mode
          </div>
          <h1 className="mt-6 text-balance text-5xl leading-[0.95] md:text-7xl">
            <span className="text-gold">From your history</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base text-muted-foreground md:text-lg">
            No mood, no genre picking. Just your watched films and how long you've got — Reelmax
            reads the taste in your Letterboxd import and your stars, and skips everything you've
            already seen.
          </p>
        </header>

        <section className="mt-10 grid gap-4 md:grid-cols-3">
          <div className="bento-tile grain rise-in p-6 md:col-span-2 md:p-8">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-primary" />
              <h2 className="text-2xl md:text-3xl">How long have you got?</h2>
            </div>
            <div className="mt-5 flex max-w-sm gap-2" role="group" aria-label="Films or series">
              {MEDIA_KINDS.map((k) => (
                <button
                  key={k.value}
                  onClick={() => setKind(k.value)}
                  aria-pressed={kind === k.value}
                  className={cn(
                    "flex-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-all",
                    kind === k.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "hover:border-primary/60",
                  )}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              {TIME_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTime(t.value)}
                  aria-pressed={time === t.value}
                  className={cn(
                    "sheen rounded-xl border border-border bg-secondary/30 px-4 py-3 text-sm transition-all duration-300",
                    "hover:-translate-y-1 hover:border-primary/60 hover:bg-secondary/60",
                    time === t.value && "border-primary bg-secondary shadow-[var(--shadow-glow)]",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bento-tile grain rise-in p-6 md:p-8">
            <h2 className="text-2xl">Your taste profile</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {rows.length} film{rows.length === 1 ? "" : "s"} in your history
              {imported > 0 ? ` · ${imported} imported` : ""} · {taste.rated} rated
            </p>
            {topGenres.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {topGenres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-primary/50 px-2.5 py-0.5 text-xs text-primary"
                  >
                    {g}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Not enough stars yet to read your genres.
              </p>
            )}
            <Button asChild variant="outline" size="sm" className="mt-5">
              <Link to="/import">Import Letterboxd data</Link>
            </Button>
          </div>
        </section>

        {user && (
          <div className="bento-tile rise-in mt-4 p-6 md:p-8">
            <TasteTailor
              userId={user.id}
              seen={taste.seen}
              likedGenres={Object.entries(taste.byGenre)
                .filter(([, v]) => v > 0.15)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 4)
                .map(([k]) => Number(k))}
            />
          </div>
        )}

        <div className="bento-tile rise-in mt-4 p-6 md:p-8">
          <AntiFilterPicker tags={antiTags} onToggle={toggleAnti} />
        </div>

        <div className="mt-8 flex flex-col items-center gap-3">
          <Button
            size="lg"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !enoughHistory}
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Reading your history…
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" /> Recommend from my history
              </>
            )}
          </Button>
          {!enoughHistory && (
            <p className="text-sm text-muted-foreground">
              Rate at least 3 films (or{" "}
              <Link to="/import" className="text-primary hover:underline">
                import your Letterboxd ratings
              </Link>
              ) so there's a taste to read.
            </p>
          )}
        </div>

        <div ref={resultsRef} className="scroll-mt-24">
          {mutation.isPending && (
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-[520px] rounded-2xl" />
              ))}
            </div>
          )}

          {mutation.data?.error && (
            <p className="mt-12 text-center text-sm text-destructive">{mutation.data.error}</p>
          )}

          {!mutation.isPending && results.length > 0 && (
            <section className="mt-14">
              <h2 className="text-3xl md:text-4xl">Because of what you've watched</h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((movie, i) => (
                  <MovieCard
                    key={movie.id}
                    movie={movie}
                    index={i}
                    signedIn={!!user}
                    saved={savedIds.has(movie.id)}
                    onSave={() => saveToggle.mutate(movie)}
                    myRating={myRatings.get(movie.id)?.rating ?? null}
                    onRate={(rating) => rate.mutate({ movie, rating })}
                  />
                ))}
              </div>
            </section>
          )}

          {!mutation.isPending &&
            mutation.isSuccess &&
            results.length === 0 &&
            !mutation.data?.error && (
              <p className="mt-12 text-center text-sm text-muted-foreground">
                Nothing new fit that window — try a longer time slot.
              </p>
            )}
        </div>
      </main>
    </>
  );
}
