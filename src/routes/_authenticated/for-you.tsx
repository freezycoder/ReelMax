import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Clock } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { MovieCard } from "@/components/MovieCard";
import { AntiFilterPicker, useAntiFilters } from "@/components/AntiFilters";
import { TasteTailor } from "@/components/TasteTailor";
import { ratingLabel } from "@/components/StarRating";
import { EmptyState, ErrorState, PosterSkeletons } from "@/components/EmptyState";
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
  const [fineTuneOpen, setFineTuneOpen] = useState(false);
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
      <main className="page-shell">
        <header className="max-w-2xl">
          <p className="text-sm font-medium text-primary">History mode</p>
          <h1 className="mt-2 text-4xl leading-none md:text-5xl">From your history</h1>
          <p className="mt-4 text-base text-muted-foreground">
            No mood picking. Reelmax reads your Letterboxd import and your stars, then fits the time
            you have.
          </p>
        </header>

        <section className="mt-10">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-primary" />
            <h2 className="font-sans text-lg font-semibold tracking-normal">
              How long have you got?
            </h2>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {TIME_OPTIONS.map((t) => (
              <button
                key={t.value}
                onClick={() => setTime(t.value)}
                aria-pressed={time === t.value}
                className={cn("chip", time === t.value && "chip-active")}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-sans text-lg font-semibold tracking-normal">Your taste profile</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {rows.length} film{rows.length === 1 ? "" : "s"} in your history
            {imported > 0 ? ` · ${imported} imported` : ""} · {taste.rated} rated
          </p>
          {topGenres.length > 0 ? (
            <p className="mt-3 text-sm text-foreground">{topGenres.join(" · ")}</p>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Not enough stars yet to read your genres.
            </p>
          )}
          <Button asChild variant="outline" className="mt-4">
            <Link to="/import">Import Letterboxd data</Link>
          </Button>
        </section>

        {user && (
          <div className="mt-10">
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

        <div className="mt-8">
          <button
            type="button"
            className="min-h-11 text-sm font-medium"
            aria-expanded={fineTuneOpen}
            onClick={() => setFineTuneOpen((open) => !open)}
          >
            Fine-tune type and filters
          </button>
          {fineTuneOpen && (
            <div className="mt-4 space-y-6">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Films or series">
                {MEDIA_KINDS.map((k) => (
                  <button
                    key={k.value}
                    onClick={() => setKind(k.value)}
                    aria-pressed={kind === k.value}
                    className={cn("chip", kind === k.value && "chip-active")}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
              <AntiFilterPicker tags={antiTags} onToggle={toggleAnti} />
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-col items-start gap-3" data-testid="primary-cta-bar">
          <Button
            size="lg"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !enoughHistory}
            data-testid="primary-cta"
          >
            {mutation.isPending ? "Reading your history…" : "Recommend from my history"}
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

        <div ref={resultsRef} className="mt-12 scroll-mt-24">
          {mutation.isPending && <PosterSkeletons />}

          {mutation.isError && (
            <ErrorState
              title="Couldn't load films"
              body="Something went wrong reading your history."
              action={
                <Button variant="outline" onClick={() => mutation.mutate()}>
                  Try again
                </Button>
              }
            />
          )}

          {mutation.data?.error && (
            <ErrorState title="Movie data unavailable" body={mutation.data.error} />
          )}

          {!mutation.isPending && results.length > 0 && (
            <section className="mt-4">
              <h2 className="text-3xl">Because of what you've watched</h2>
              <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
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
              <EmptyState
                icon={Clock}
                title="Nothing new fit that window"
                body="Try a longer time slot."
              />
            )}
        </div>
      </main>
    </>
  );
}
