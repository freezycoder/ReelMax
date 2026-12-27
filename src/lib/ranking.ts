import { MOODS, type Recommendation } from "./moods";

export type RankInput = {
  mood: string | null;
  genres: number[];
  maxRuntime: number;
  /** 1 = loose (surface great films), 5 = strict (mood purity above all) */
  intensity?: number;
  /** Learned genre affinity from your own star ratings, -1..1 per TMDB genre id */
  taste?: Record<number, number>;
  /** History mode: ignore mood + genre picks, let watch history and time decide */
  tasteOnly?: boolean;
};

/** How well the film sits with the genres you rate highly (0..1, 0.6 = no data). */
export function tasteScore(genreIds: number[], taste?: Record<number, number>) {
  if (!taste) return { score: 0.6, signal: 0 };
  const values = genreIds
    .map((g) => taste[g])
    .filter((v): v is number => typeof v === "number" && v !== 0);
  if (!values.length) return { score: 0.6, signal: 0 };
  const signal = values.reduce((s, v) => s + v, 0) / values.length;
  return { score: Math.min(1, Math.max(0, 0.6 + signal * 0.4)), signal };
}

export type MovieFacts = {
  genreIds: number[];
  runtime: number | null;
  tmdbScore: number;
  tmdbVotes: number;
  imdb: string | null;
  rottenTomatoes: string | null;
  year: string;
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Parse "87%" -> 0.87, "7.8" -> 0.78 */
export const parsePercent = (v: string | null) => {
  if (!v) return null;
  const n = Number(String(v).replace("%", "").trim());
  return Number.isFinite(n) ? clamp01(n / 100) : null;
};
export const parseImdb = (v: string | null) => {
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? clamp01(n / 10) : null;
};

/** Weighted blend of TMDB / IMDb / RT, with a Bayesian pull on thin TMDB vote counts. */
export function qualityScore(f: MovieFacts) {
  const PRIOR = 6.4;
  const MIN_VOTES = 500;
  const tmdb = clamp01(
    (f.tmdbScore * f.tmdbVotes + PRIOR * MIN_VOTES) / (f.tmdbVotes + MIN_VOTES) / 10,
  );
  const imdb = parseImdb(f.imdb);
  const rt = parsePercent(f.rottenTomatoes);

  const parts: { v: number; w: number }[] = [{ v: tmdb, w: 1 }];
  if (imdb !== null) parts.push({ v: imdb, w: 1.4 });
  if (rt !== null) parts.push({ v: rt, w: 1.2 });

  const total = parts.reduce((s, p) => s + p.w, 0);
  const blended = parts.reduce((s, p) => s + p.v * p.w, 0) / total;
  // Reward agreement across sources: penalise wide spread.
  const values = parts.map((p) => p.v);
  const spread = Math.max(...values) - Math.min(...values);
  return clamp01(blended - spread * 0.12);
}

/** How well the film's genres match the chosen mood. */
export function moodScore(genreIds: number[], moodId: string | null, intensity = 3) {
  if (!moodId) return { score: 0.6, matched: [] as number[] };
  const mood = MOODS.find((m) => m.id === moodId);
  if (!mood) return { score: 0.6, matched: [] as number[] };
  const strength = clamp01((intensity - 1) / 4); // 0 loose -> 1 strict

  const matched = genreIds.filter((g) => (mood.weights[g] ?? 0) > 0);
  const best = matched.reduce((s, g) => Math.max(s, mood.weights[g] ?? 0), 0);
  const support = matched.reduce((s, g) => s + (mood.weights[g] ?? 0), 0);
  const clash = genreIds.filter((g) => mood.avoid?.includes(g)).length;

  const affinity = best * 0.7 + (Math.min(support, 2) / 2) * 0.3;
  // Strict intensity punishes weak affinity and clashing genres much harder.
  const clashPenalty = clash * (0.12 + strength * 0.3);
  const score = clamp01(
    (affinity - clashPenalty) * (0.75 + strength * 0.25) + (1 - strength) * 0.18,
  );
  return { score, matched };
}

/** Explicit genre picks are a hard-ish preference: full credit for coverage. */
export function genreScore(genreIds: number[], selected: number[]) {
  if (!selected.length) return { score: 0.6, hits: [] as number[] };
  const hits = selected.filter((g) => genreIds.includes(g));
  if (!hits.length) return { score: 0, hits };
  const coverage = hits.length / selected.length;
  return { score: clamp01(0.6 + coverage * 0.4), hits };
}

/** Fits comfortably inside the window = best; slightly over = steep penalty. */
export function timeScore(runtime: number | null, maxRuntime: number) {
  if (!runtime) return 0.5;
  if (maxRuntime >= 400) return runtime >= 80 ? 1 : 0.8;
  if (runtime > maxRuntime) return clamp01(1 - (runtime - maxRuntime) / 25) * 0.4;
  const slack = (maxRuntime - runtime) / maxRuntime;
  // Sweet spot: uses 70-100% of the available time.
  return clamp01(1 - Math.max(0, slack - 0.3) * 1.4);
}

/** Small nudge so results aren't all from the same decade. */
export function freshnessScore(year: string) {
  const y = Number(year);
  if (!Number.isFinite(y)) return 0.5;
  const age = new Date().getFullYear() - y;
  if (age <= 5) return 1;
  if (age <= 15) return 0.85;
  if (age <= 30) return 0.7;
  return 0.6;
}

const GENRE_NAME: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  9648: "Mystery",
  10402: "Music",
  10749: "Romance",
  878: "Sci-Fi",
  53: "Thriller",
  10752: "War",
  37: "Western",
};

export function rank(facts: MovieFacts, input: RankInput) {
  const q = qualityScore(facts);
  const intensity = Math.min(5, Math.max(1, Number(input.intensity) || 3));
  const strength = clamp01((intensity - 1) / 4);
  const m = moodScore(facts.genreIds, input.mood, intensity);
  const g = genreScore(facts.genreIds, input.genres);
  const t = timeScore(facts.runtime, input.maxRuntime);
  const f = freshnessScore(facts.year);
  const ta = tasteScore(facts.genreIds, input.taste);

  if (input.tasteOnly) {
    const W = { taste: 0.46, quality: 0.3, time: 0.18, fresh: 0.06 };
    const raw = ta.score * W.taste + q * W.quality + t * W.time + f * W.fresh;
    const reasons: string[] = [];
    if (ta.signal >= 0.35) reasons.push("Right in the lane of your watch history");
    else if (ta.signal >= 0.1) reasons.push("Leans on genres you rate well");
    else if (ta.signal <= -0.2) reasons.push("A stretch beyond your usual history");
    if (t >= 0.85 && facts.runtime) reasons.push("Right length for your window");
    if (q >= 0.78) reasons.push("Strong across IMDb, RT and TMDB");
    return { matchScore: Math.round(clamp01(raw) * 100), reasons: reasons.slice(0, 3) };
  }

  // Loose leans on ratings; strict leans on mood fit.
  const tasteW = input.taste && ta.signal !== 0 ? 0.14 : 0;
  const moodW = (input.mood ? 0.14 + strength * 0.22 : 0) * (1 - tasteW);
  const qualityW = (0.42 - strength * 0.14 + (input.mood ? 0 : 0.12)) * (1 - tasteW);
  const rest = 1 - moodW - qualityW - tasteW;
  const W = {
    quality: qualityW,
    mood: moodW,
    taste: tasteW,
    genre: rest * 0.55,
    time: rest * 0.38,
    fresh: rest * 0.07,
  };
  const raw =
    q * W.quality +
    m.score * W.mood +
    ta.score * W.taste +
    g.score * W.genre +
    t * W.time +
    f * W.fresh;

  const reasons: string[] = [];
  if (ta.signal >= 0.25) reasons.push("Close to the films you rate highly");
  else if (ta.signal <= -0.3) reasons.push("Outside your usual taste — a stretch pick");
  const mood = MOODS.find((x) => x.id === input.mood);
  if (mood && m.matched.length) {
    reasons.push(
      intensity >= 4
        ? `Squarely in your ${mood.label.toLowerCase()} lane`
        : `Fits your ${mood.label.toLowerCase()} mood`,
    );
  }
  if (g.hits.length) {
    reasons.push(`Matches ${g.hits.map((id) => GENRE_NAME[id] ?? "your pick").join(" + ")}`);
  }
  if (t >= 0.85 && facts.runtime) reasons.push("Right length for your window");
  if (q >= 0.78) reasons.push("Strong across IMDb, RT and TMDB");
  else if (
    parsePercent(facts.rottenTomatoes) !== null &&
    parsePercent(facts.rottenTomatoes)! >= 0.85
  )
    reasons.push("Certified crowd-pleaser on Rotten Tomatoes");

  return { matchScore: Math.round(clamp01(raw) * 100), reasons: reasons.slice(0, 3) };
}

export function sortByMatch(list: Recommendation[]) {
  return [...list].sort((a, b) => b.matchScore - a.matchScore || b.tmdbScore - a.tmdbScore);
}
