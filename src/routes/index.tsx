import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Film } from "lucide-react";
import * as m from "motion/react-m";

import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { ratingLabel } from "@/components/StarRating";
import { ProgrammeList } from "@/components/ProgrammeList";
import { MoodRow } from "@/components/MoodRow";
import { AntiFilterPicker, useAntiFilters } from "@/components/AntiFilters";
import { EmptyState, ErrorState, PosterSkeletons } from "@/components/EmptyState";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import {
  addToWatchlist,
  fetchPreferences,
  fetchWatchlist,
  removeFromWatchlist,
  savePreferences,
} from "@/lib/watchlist";
import { buildTaste, clearRating, fetchRatings, rateMovie } from "@/lib/ratings";
import { storeProgramme } from "@/lib/programme-cache";
import {
  GENRES,
  INTENSITY_LEVELS,
  MEDIA_KINDS,
  MOODS,
  TIME_OPTIONS,
  type MediaKind,
  type Recommendation,
} from "@/lib/moods";
import { recommendMovies } from "@/lib/movies.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Reelmax — Find a film for your mood, genre and free time" },
      {
        name: "description",
        content:
          "Pick a mood, a genre and how much time you have. Reelmax finds films with IMDb and Rotten Tomatoes ratings in seconds.",
      },
      { property: "og:title", content: "Reelmax — Films for your mood and your time" },
      {
        property: "og:description",
        content:
          "Mood + genre + free time in, great film out. IMDb and Rotten Tomatoes scores included.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { property: "og:image", content: "/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "/og-image.jpg" },
    ],
  }),
  component: Index,
});

function Index() {
  const [mood, setMood] = useState<string | null>(null);
  const [genres, setGenres] = useState<number[]>([]);
  const [time, setTime] = useState<number>(110);
  const [intensity, setIntensity] = useState<number>(3);
  const [kind, setKind] = useState<MediaKind>("movie");
  const [fineTuneOpen, setFineTuneOpen] = useState(false);
  const { tags: antiTags, toggle: toggleAnti } = useAntiFilters();
  const revealed = useRef(false);
  const skipMoodFetch = useRef(true);

  const resultsRef = useRef<HTMLDivElement | null>(null);

  const recommend = useServerFn(recommendMovies);
  const mutation = useMutation({
    mutationFn: (input: {
      mood: string | null;
      genres: number[];
      maxRuntime: number;
      intensity: number;
      taste?: Record<number, number>;
      exclude?: number[];
      excludeTags?: string[];
      kind?: MediaKind;
      scroll?: boolean;
    }) => {
      const { scroll: _scroll, ...data } = input;
      return recommend({ data });
    },
    onSuccess: (data, variables) => {
      if (data.results?.length) storeProgramme(data.results);
      if (!(variables as { scroll?: boolean }).scroll) return;
      requestAnimationFrame(() =>
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    },
  });

  const { user } = useAuth();
  const queryClient = useQueryClient();

  const prefsQuery = useQuery({
    queryKey: ["preferences", user?.id],
    queryFn: fetchPreferences,
    enabled: !!user,
  });

  const watchlistQuery = useQuery({
    queryKey: ["watchlist"],
    queryFn: fetchWatchlist,
    enabled: !!user,
  });

  const [prefsApplied, setPrefsApplied] = useState(false);
  useEffect(() => {
    const p = prefsQuery.data;
    if (!p || prefsApplied) return;
    setMood(p.mood);
    setGenres(p.genres ?? []);
    setTime(p.max_runtime);
    setIntensity(p.intensity);
    setPrefsApplied(true);
  }, [prefsQuery.data, prefsApplied]);

  const ratingsQuery = useQuery({
    queryKey: ["ratings"],
    queryFn: fetchRatings,
    enabled: !!user,
  });

  const taste = buildTaste(ratingsQuery.data ?? []);
  const myRatings = new Map((ratingsQuery.data ?? []).map((r) => [r.movie_id, r.rating]));

  const rate = useMutation({
    mutationFn: async (v: { movie: Recommendation; rating: number | null }) => {
      if (!user) throw new Error("not signed in");
      if (v.rating === null) await clearRating(v.movie.id);
      else await rateMovie({ userId: user.id, movie: v.movie, rating: v.rating });
      return v.rating;
    },
    onSuccess: (rating) => {
      toast.success(
        rating === null
          ? "Rating cleared"
          : `Noted — ${ratingLabel(rating)?.toLowerCase()}. Your next picks will lean this way.`,
      );
      queryClient.invalidateQueries({ queryKey: ["ratings"] });
    },
    onError: () => toast.error("Couldn't save that rating"),
  });

  const savedIds = new Set((watchlistQuery.data ?? []).map((r) => r.movie_id));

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

  const selectedMood = MOODS.find((m) => m.id === mood);
  const level = INTENSITY_LEVELS.find((l) => l.value === intensity) ?? INTENSITY_LEVELS[2]!;

  const toggleGenre = (id: number) =>
    setGenres((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));

  const run = (scroll = true, nextMood = selectedMood?.id ?? null) => {
    const input = {
      mood: nextMood,
      genres,
      maxRuntime: time,
      intensity,
      ...(taste.rated >= 2 ? { taste: taste.byGenre } : {}),
      exclude: taste.seen,
      excludeTags: antiTags,
      kind,
      scroll,
    };
    mutation.mutate(input);
    if (user) {
      void savePreferences(user.id, {
        mood: input.mood,
        genres: input.genres,
        max_runtime: input.maxRuntime,
        intensity: input.intensity,
      }).catch(() => undefined);
    }
  };

  useEffect(() => {
    run(false);
    // Load tonight's default programme once so home is not an empty form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (skipMoodFetch.current) {
      skipMoodFetch.current = false;
      return;
    }
    run(false, mood);
    // Refresh the programme when the mood radio changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mood]);

  const results = mutation.data?.results ?? [];
  const showReveal = !revealed.current && results.length > 0;
  useEffect(() => {
    if (results.length > 0) revealed.current = true;
  }, [results.length]);

  return (
    <>
      <SiteHeader />
      <main className="page-shell" data-testid="page-main">
        <h1 className="text-[2.75rem] leading-none md:text-[4.25rem]">Tonight</h1>

        <section className="mt-8">
          <MoodRow
            mood={mood}
            onChange={(next) => {
              setMood(next);
            }}
          />
        </section>

        <div
          className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          data-testid="primary-cta-bar"
        >
          <button
            type="button"
            className="flex min-h-11 items-center gap-2 text-base"
            aria-expanded={fineTuneOpen}
            onClick={() => setFineTuneOpen((open) => !open)}
          >
            Fine-tune
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200 motion-reduce:transition-none",
                fineTuneOpen && "rotate-180",
              )}
            />
          </button>
          <Button
            size="lg"
            onClick={() => run(true)}
            disabled={mutation.isPending}
            data-testid="primary-cta"
            className="w-full sm:w-auto"
          >
            {mutation.isPending ? "Finding films…" : "Find films"}
          </Button>
        </div>

        {fineTuneOpen && (
          <div className="relative z-10 mt-6 border-t border-border bg-background">
            <section className="border-b border-border py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg">Intensity</h2>
                <span className="figure text-sm">{level.label}</span>
              </div>
              <div
                className="mt-3 grid grid-cols-2 gap-px bg-border sm:grid-cols-5"
                role="group"
                aria-label="Mood intensity"
              >
                {INTENSITY_LEVELS.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    disabled={!mood}
                    onClick={() => setIntensity(l.value)}
                    aria-pressed={intensity === l.value}
                    className={cn(
                      "min-h-11 bg-background px-2 text-sm disabled:opacity-40",
                      intensity === l.value
                        ? "font-semibold text-accent shadow-[inset_0_-2px_0_0_var(--color-accent)]"
                        : "text-foreground",
                    )}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="border-b border-border py-5">
              <h2 className="text-lg">Format</h2>
              <div
                className="mt-3 grid grid-cols-3 gap-px bg-border"
                role="group"
                aria-label="Films or series"
              >
                {MEDIA_KINDS.map((k) => (
                  <button
                    key={k.value}
                    onClick={() => setKind(k.value)}
                    aria-pressed={kind === k.value}
                    className={cn(
                      "min-h-11 bg-background text-base",
                      kind === k.value
                        ? "font-semibold text-accent shadow-[inset_0_-2px_0_0_var(--color-accent)]"
                        : "text-foreground",
                    )}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="border-b border-border py-5">
              <h2 className="text-lg">Runtime</h2>
              <div className="mt-3 grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
                {TIME_OPTIONS.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setTime(t.value)}
                    aria-pressed={time === t.value}
                    className={cn(
                      "min-h-11 bg-background px-2 text-base",
                      time === t.value
                        ? "font-semibold text-accent shadow-[inset_0_-2px_0_0_var(--color-accent)]"
                        : "text-foreground",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="border-b border-border py-5">
              <h2 className="text-lg">Genre</h2>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                {GENRES.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => toggleGenre(g.id)}
                    aria-pressed={genres.includes(g.id)}
                    className={cn("chip", genres.includes(g.id) && "chip-active")}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            </section>

            <div className="py-5">
              <AntiFilterPicker tags={antiTags} onToggle={toggleAnti} />
            </div>
          </div>
        )}

        <section ref={resultsRef} className="mt-10 scroll-mt-24" data-testid="results">
          {mutation.isPending && results.length === 0 && <PosterSkeletons />}

          {mutation.isError && (
            <ErrorState
              title="Couldn't load films"
              body="Try again in a moment."
              action={
                <Button variant="outline" onClick={() => run(true)}>
                  Try again
                </Button>
              }
            />
          )}

          {mutation.data?.error && (
            <ErrorState title="Movie data unavailable" body={mutation.data.error} />
          )}

          {results.length > 0 && (
            <>
              <h2 className="text-[2rem] md:text-[2.75rem]">Programme</h2>
              <m.div
                className="mt-2"
                animate={{ opacity: mutation.isPending ? 0.55 : 1 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                <ProgrammeList
                  results={results}
                  signedIn={!!user}
                  savedIds={savedIds}
                  ratings={myRatings}
                  reveal={showReveal}
                  onSave={(movie) => saveToggle.mutate(movie)}
                  onRate={(movie, rating) => rate.mutate({ movie, rating })}
                />
              </m.div>
            </>
          )}

          {mutation.data?.results?.length === 0 && !mutation.data.error && (
            <EmptyState icon={Film} title="No films matched" body="Loosen genre or runtime." />
          )}
        </section>
      </main>
    </>
  );
}
