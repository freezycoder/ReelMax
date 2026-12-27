import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Clock, Film, Loader2, Sparkles, Ticket } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { IntensitySlider } from "@/components/IntensitySlider";
import { SiteHeader } from "@/components/SiteHeader";
import { ratingLabel } from "@/components/StarRating";
import { MovieCard } from "@/components/MovieCard";
import { AntiFilterPicker, useAntiFilters } from "@/components/AntiFilters";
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
  const { tags: antiTags, toggle: toggleAnti } = useAntiFilters();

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
    }) => recommend({ data: input }),
    onSuccess: () =>
      requestAnimationFrame(() =>
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      ),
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
  const myRatings = new Map((ratingsQuery.data ?? []).map((r) => [r.movie_id, r]));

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
  const selectedTime = TIME_OPTIONS.find((t) => t.value === time);
  const level = INTENSITY_LEVELS.find((l) => l.value === intensity) ?? INTENSITY_LEVELS[2]!;

  const toggleGenre = (id: number) =>
    setGenres((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));

  const run = () => {
    const input = {
      mood: selectedMood?.id ?? null,
      genres,
      maxRuntime: time,
      intensity,
      ...(taste.rated >= 2 ? { taste: taste.byGenre } : {}),
      exclude: taste.seen,
      excludeTags: antiTags,
      kind,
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

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-5 pb-28 pt-12 md:pt-20">
        <header className="rise-in text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            <span className="marquee-dot h-1.5 w-1.5 rounded-full bg-primary" />
            TMDB · IMDb · Rotten Tomatoes
          </div>
          <h1 className="mt-6 text-balance text-6xl leading-[0.95] md:text-8xl">
            <span className="text-gold">Reelmax</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base text-muted-foreground md:text-lg">
            Tell us how you feel, what you're in the mood to watch, and how long you've got. We'll
            do the deciding.
          </p>
        </header>

        {/* Bento picker */}
        <section className="mt-12 grid gap-4 md:grid-cols-3">
          <div className="bento-tile grain rise-in p-6 md:col-span-2 md:p-8">
            <Step number={1} title="How are you feeling?" />
            <div className="-mx-6 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 sm:pb-0">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMood(m.id === mood ? null : m.id)}
                  aria-pressed={mood === m.id}
                  className={cn(
                    "sheen group relative min-w-[45%] shrink-0 snap-center overflow-hidden rounded-xl border border-border bg-secondary/30 p-4 text-left transition-all duration-300 sm:min-w-0",
                    "hover:-translate-y-1 hover:border-primary/60 hover:bg-secondary/60 active:scale-[0.98]",
                    mood === m.id && "border-primary bg-secondary shadow-[var(--shadow-glow)]",
                  )}
                >
                  <span className="block text-2xl transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6">
                    {m.emoji}
                  </span>
                  <span className="mt-2 block text-sm font-semibold">{m.label}</span>
                  <span className="block text-xs text-muted-foreground">{m.blurb}</span>
                </button>
              ))}
            </div>
            <p className="mt-1 text-center text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:hidden">
              Swipe for more moods
            </p>

            <div className="mt-6 rounded-xl border border-border bg-secondary/25 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label htmlFor="intensity" className="text-sm font-semibold">
                  How much should the mood steer things?
                </label>
                <span className="text-sm font-semibold text-primary">
                  {level.label}
                  <span className="ml-2 font-normal text-muted-foreground">{level.hint}</span>
                </span>
              </div>
              <IntensitySlider
                className="mt-5"
                min={1}
                max={5}
                value={intensity}
                onChange={(v) => setIntensity(v)}
                aria-label="Mood intensity"
                disabled={!mood}
              />
              <div className="mt-2 grid grid-cols-5 gap-1">
                {INTENSITY_LEVELS.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    disabled={!mood}
                    onClick={() => setIntensity(l.value)}
                    aria-pressed={intensity === l.value}
                    className={cn(
                      "rounded-lg py-2 text-[11px] uppercase tracking-[0.1em] transition-colors disabled:opacity-40",
                      intensity === l.value
                        ? "bg-primary/15 text-primary"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              {!mood && (
                <p className="mt-2 text-xs text-muted-foreground">Pick a mood above to use this.</p>
              )}
            </div>
          </div>

          <div className="bento-tile rise-in flex flex-col justify-between p-6 md:p-8">
            <Step number={3} title="Your window" />
            <div className="mt-5 flex gap-2" role="group" aria-label="Films or series">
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
            <div className="mt-5 space-y-2.5">
              {TIME_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTime(t.value)}
                  aria-pressed={time === t.value}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border border-border bg-secondary/30 px-4 py-3 text-left transition-all duration-300",
                    "hover:translate-x-1 hover:border-primary/60",
                    time === t.value && "border-primary bg-secondary shadow-[var(--shadow-glow)]",
                  )}
                >
                  <Clock
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      time === t.value ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{t.label}</span>
                    <span className="block text-xs text-muted-foreground">{t.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="bento-tile rise-in p-6 md:col-span-3 md:p-8">
            <Step
              number={2}
              title="Any genre in mind?"
              hint="Optional — we'll infer it from your mood"
            />
            <div className="mt-5 flex flex-wrap gap-2">
              {GENRES.map((g) => (
                <button
                  key={g.id}
                  onClick={() => toggleGenre(g.id)}
                  aria-pressed={genres.includes(g.id)}
                  className={cn(
                    "rounded-full border border-border px-4 py-1.5 text-sm text-muted-foreground transition-all duration-200",
                    "hover:-translate-y-0.5 hover:border-primary/60 hover:text-foreground active:scale-95",
                    genres.includes(g.id) &&
                      "border-primary bg-primary font-semibold text-primary-foreground shadow-[var(--shadow-glow)] hover:text-primary-foreground",
                  )}
                >
                  {g.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="bento-tile rise-in mt-4 p-6 md:p-8">
          <AntiFilterPicker tags={antiTags} onToggle={toggleAnti} />
        </div>

        {/* Sticky action bar */}
        <div className="sticky bottom-4 z-20 mt-6">
          <div className="surface-card flex flex-col items-center gap-4 p-4 md:flex-row md:justify-between md:px-6">
            <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              <Ticket className="h-4 w-4 text-primary" />
              <span className="text-foreground">
                {selectedMood ? `${selectedMood.emoji} ${selectedMood.label}` : "Any mood"}
              </span>
              <span>·</span>
              <span className="text-foreground">
                {genres.length
                  ? `${genres.length} genre${genres.length > 1 ? "s" : ""}`
                  : "Any genre"}
              </span>
              <span>·</span>
              <span className="text-foreground">{selectedTime?.label}</span>
              {selectedMood && (
                <>
                  <span>·</span>
                  <span className="text-foreground">Mood {level.label.toLowerCase()}</span>
                </>
              )}
              {antiTags.length > 0 && (
                <>
                  <span>·</span>
                  <span className="text-foreground">
                    {antiTags.length} filter{antiTags.length > 1 ? "s" : ""} off
                  </span>
                </>
              )}
              {taste.rated >= 2 && (
                <>
                  <span>·</span>
                  <span className="text-primary">Tuned to {taste.rated} films you rated</span>
                </>
              )}
            </p>
            <Button
              size="lg"
              onClick={run}
              disabled={mutation.isPending}
              className="w-full rounded-xl py-6 text-base font-semibold transition-transform hover:scale-[1.02] active:scale-95 md:w-auto md:px-10"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Finding your film…
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" /> Recommend me a film
                </>
              )}
            </Button>
          </div>
        </div>

        <section ref={resultsRef} className="mt-16 scroll-mt-8">
          {mutation.isPending && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-[26rem] w-full rounded-2xl" />
              ))}
            </div>
          )}

          {mutation.isError && (
            <p className="text-center text-sm text-destructive">
              Something went wrong finding films. Please try again.
            </p>
          )}

          {mutation.data?.error && (
            <p className="text-center text-sm text-muted-foreground">{mutation.data.error}</p>
          )}

          {mutation.data?.results && mutation.data.results.length > 0 && (
            <>
              <h2 className="text-center text-4xl md:text-5xl">
                Tonight's <span className="text-gold">shortlist</span>
              </h2>
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {mutation.data.results.map((movie, i) => (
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
            </>
          )}

          {mutation.data?.results?.length === 0 && !mutation.data.error && (
            <p className="text-center text-sm text-muted-foreground">
              No films matched that combination. Try loosening the genre or the time limit.
            </p>
          )}

          {!mutation.data && !mutation.isPending && !mutation.isError && (
            <div className="bento-tile grain flex flex-col items-center gap-3 px-6 py-16 text-center">
              <Film className="h-8 w-8 text-primary" />
              <p className="max-w-sm text-sm text-muted-foreground">
                Your shortlist appears here — ranked by how well each film fits your mood, your
                genres and your evening.
              </p>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function Step({ number, title, hint }: { number: number; title: string; hint?: string }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="text-xs font-semibold tracking-[0.2em] text-primary">
        {String(number).padStart(2, "0")}
      </span>
      <h2 className="text-2xl md:text-3xl">{title}</h2>
      {hint && <span className="hidden text-xs text-muted-foreground sm:inline">{hint}</span>}
    </div>
  );
}
