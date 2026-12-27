import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Clock, Film } from "lucide-react";

import { Button } from "@/components/ui/button";
import { IntensitySlider } from "@/components/IntensitySlider";
import { SiteHeader } from "@/components/SiteHeader";
import { ratingLabel } from "@/components/StarRating";
import { MovieCard } from "@/components/MovieCard";
import { MoodIcon } from "@/components/MoodIcon";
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
      <main className="page-shell" data-testid="page-main">
        <header className="max-w-2xl">
          <p className="text-sm font-medium text-primary">Tonight's pick</p>
          <h1 className="mt-2 text-4xl leading-none md:text-5xl">A film that fits the evening</h1>
          <p className="mt-4 max-w-xl text-base text-muted-foreground">
            Choose a mood and get a shortlist. Runtime, intensity and genre stay out of the way
            until you want them.
          </p>
        </header>

        <section className="mt-10" aria-labelledby="mood-heading">
          <h2 id="mood-heading" className="font-sans text-lg font-semibold tracking-normal">
            How are you feeling?
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MOODS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMood(m.id === mood ? null : m.id)}
                aria-pressed={mood === m.id}
                className={cn(
                  "flex min-h-11 flex-col items-start gap-2 rounded-lg border border-border px-3 py-3 text-left",
                  mood === m.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "hover:border-primary/70",
                )}
              >
                <MoodIcon name={m.icon} className="h-5 w-5" />
                <span className="text-sm font-semibold">{m.label}</span>
                <span
                  className={cn(
                    "text-xs",
                    mood === m.id ? "text-primary-foreground/80" : "text-muted-foreground",
                  )}
                >
                  {m.blurb}
                </span>
              </button>
            ))}
          </div>
        </section>

        <div
          className="mt-8 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between"
          data-testid="primary-cta-bar"
        >
          <p className="text-sm text-muted-foreground">
            <span className="text-foreground">
              {selectedMood ? selectedMood.label : "Any mood"}
            </span>
            {" · "}
            {genres.length ? `${genres.length} genre${genres.length > 1 ? "s" : ""}` : "Any genre"}
            {" · "}
            {selectedTime?.label}
            {selectedMood ? ` · Mood ${level.label.toLowerCase()}` : ""}
          </p>
          <Button
            size="lg"
            onClick={run}
            disabled={mutation.isPending}
            data-testid="primary-cta"
            className="w-full sm:w-auto"
          >
            {mutation.isPending ? "Finding films…" : "Find films"}
          </Button>
        </div>

        <div className="mt-6">
          <button
            type="button"
            className="flex min-h-11 items-center gap-2 text-sm font-medium text-foreground"
            aria-expanded={fineTuneOpen}
            onClick={() => setFineTuneOpen((open) => !open)}
          >
            Fine-tune intensity, type, runtime and filters
            <ChevronDown
              className={cn("h-4 w-4 transition-transform", fineTuneOpen && "rotate-180")}
            />
          </button>

          {fineTuneOpen && (
            <div className="mt-6 space-y-8">
              <section>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label htmlFor="intensity" className="text-sm font-semibold">
                    How much should the mood steer things?
                  </label>
                  <span className="text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">{level.label}</span>
                    {" · "}
                    {level.hint}
                  </span>
                </div>
                <IntensitySlider
                  className="mt-4"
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
                        "min-h-11 rounded-md text-xs disabled:opacity-40",
                        intensity === l.value
                          ? "bg-secondary font-semibold text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
                {!mood && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Pick a mood above to use intensity.
                  </p>
                )}
              </section>

              <section>
                <h2 className="font-sans text-base font-semibold tracking-normal">
                  Films, series, or both
                </h2>
                <div
                  className="mt-3 flex flex-wrap gap-2"
                  role="group"
                  aria-label="Films or series"
                >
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
              </section>

              <section>
                <h2 className="font-sans text-base font-semibold tracking-normal">
                  How long have you got?
                </h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {TIME_OPTIONS.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => setTime(t.value)}
                      aria-pressed={time === t.value}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-lg border border-border px-4 py-3 text-left",
                        time === t.value && "border-primary bg-secondary",
                      )}
                    >
                      <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span>
                        <span className="block text-sm font-semibold">{t.label}</span>
                        <span className="block text-sm text-muted-foreground">{t.hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="font-sans text-base font-semibold tracking-normal">
                  Any genre in mind?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Optional. Mood already steers the list.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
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

              <AntiFilterPicker tags={antiTags} onToggle={toggleAnti} />
            </div>
          )}
        </div>

        <section ref={resultsRef} className="mt-14 scroll-mt-24" data-testid="results">
          {mutation.isPending && <PosterSkeletons />}

          {mutation.isError && (
            <ErrorState
              title="Couldn't load films"
              body="Something went wrong finding films. Try again in a moment."
              action={
                <Button variant="outline" onClick={run}>
                  Try again
                </Button>
              }
            />
          )}

          {mutation.data?.error && (
            <ErrorState title="Movie data unavailable" body={mutation.data.error} />
          )}

          {mutation.data?.results && mutation.data.results.length > 0 && (
            <>
              <h2 className="text-3xl md:text-4xl">Tonight's shortlist</h2>
              <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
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
            <EmptyState
              icon={Film}
              title="No films matched"
              body="Try loosening the genre or the time limit."
            />
          )}

          {!mutation.data && !mutation.isPending && !mutation.isError && (
            <EmptyState
              icon={Film}
              title="Your shortlist lands here"
              body="Pick a mood if you like, then find films. Defaults already cover a standard evening."
            />
          )}
        </section>
      </main>
    </>
  );
}
