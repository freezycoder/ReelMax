export type MoodIcon =
  "coffee" | "zap" | "cloud-rain" | "telescope" | "laugh" | "ghost" | "sunrise" | "heart";

export type Mood = {
  id: string;
  label: string;
  icon: MoodIcon;
  blurb: string;
  /** TMDB genre ids that fit the mood */
  genres: number[];
  /** Per-genre affinity weights (0-1). Genres absent score 0. */
  weights: Record<number, number>;
  /** Genres that actively clash with the mood */
  avoid?: number[];
  /** Preferred TMDB keyword ids that reinforce the mood */
  keywords?: number[];
};

export const MOODS: Mood[] = [
  {
    id: "cozy",
    label: "Cozy",
    icon: "coffee",
    blurb: "Warm, gentle, low stakes",
    genres: [10751, 35, 10749],
    weights: { 10751: 1, 35: 0.9, 10749: 0.7, 16: 0.6, 14: 0.4, 18: 0.25 },
    avoid: [27, 53, 10752],
  },
  {
    id: "thrilled",
    label: "Thrilled",
    icon: "zap",
    blurb: "Pulse-racing tension",
    genres: [53, 28, 80],
    weights: { 53: 1, 28: 0.9, 80: 0.8, 878: 0.5, 12: 0.4, 9648: 0.4 },
    avoid: [10751, 10749],
  },
  {
    id: "heartbroken",
    label: "Heartbroken",
    icon: "cloud-rain",
    blurb: "Let it all out",
    genres: [18, 10749],
    weights: { 18: 1, 10749: 0.8, 10402: 0.4, 36: 0.3 },
    avoid: [28, 27, 35],
  },
  {
    id: "curious",
    label: "Curious",
    icon: "telescope",
    blurb: "Ideas and discovery",
    genres: [99, 878, 36],
    weights: { 99: 1, 878: 0.85, 36: 0.7, 9648: 0.5, 18: 0.3 },
    avoid: [16],
  },
  {
    id: "silly",
    label: "Silly",
    icon: "laugh",
    blurb: "Turn the brain off",
    genres: [35, 16],
    weights: { 35: 1, 16: 0.8, 10751: 0.6, 12: 0.3 },
    avoid: [18, 99, 10752],
  },
  {
    id: "spooked",
    label: "Spooked",
    icon: "ghost",
    blurb: "Lights off, please",
    genres: [27, 9648],
    weights: { 27: 1, 9648: 0.85, 53: 0.6, 878: 0.35 },
    avoid: [10751, 35],
  },
  {
    id: "inspired",
    label: "Inspired",
    icon: "sunrise",
    blurb: "Big, uplifting stories",
    genres: [12, 36, 10402],
    weights: { 12: 1, 36: 0.8, 10402: 0.7, 18: 0.5, 99: 0.4 },
    avoid: [27],
  },
  {
    id: "romantic",
    label: "Romantic",
    icon: "heart",
    blurb: "Butterflies guaranteed",
    genres: [10749, 35],
    weights: { 10749: 1, 35: 0.7, 18: 0.5, 10402: 0.3 },
    avoid: [27, 10752],
  },
];

export const GENRES: { id: number; name: string }[] = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Sci-Fi" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" },
];

export const TIME_OPTIONS = [
  { value: 90, label: "Under 1h30", hint: "A quick one" },
  { value: 110, label: "Under 1h50", hint: "Standard evening" },
  { value: 135, label: "Under 2h15", hint: "Proper feature" },
  { value: 400, label: "No limit", hint: "Epics welcome" },
];

export type MediaKind = "movie" | "tv" | "both";
export const MEDIA_KINDS: { value: MediaKind; label: string }[] = [
  { value: "movie", label: "Films" },
  { value: "tv", label: "Series" },
  { value: "both", label: "Both" },
];

export type Recommendation = {
  /** TMDB id; series use the negative id so they never clash with films */
  id: number;
  mediaType?: "movie" | "tv";
  /** series only */
  seasons?: number | null;
  title: string;
  year: string;
  overview: string;
  runtime: number | null;
  poster: string | null;
  backdrop: string | null;
  tmdbScore: number;
  genres: string[];
  imdb: string | null;
  rottenTomatoes: string | null;
  imdbId: string | null;
  /** 0-100 overall fit for the request */
  matchScore: number;
  /** Human-readable reasons behind the score */
  reasons: string[];
};

export const INTENSITY_LEVELS: { value: number; label: string; hint: string }[] = [
  { value: 1, label: "Barely", hint: "Just show me great films" },
  { value: 2, label: "A little", hint: "Ratings lead, mood nudges" },
  { value: 3, label: "Balanced", hint: "Mood and quality, evenly" },
  { value: 4, label: "Strongly", hint: "Mood fit over pedigree" },
  { value: 5, label: "All in", hint: "Nothing that breaks the mood" },
];

export type AntiFilter = {
  id: string;
  label: string;
  hint: string;
  /** TMDB genre ids to exclude outright */
  genres?: number[];
  /** TMDB keyword ids to exclude from the discover pool */
  keywords?: number[];
  /** original languages to block */
  languages?: string[];
  /** block only when language and genre both match (e.g. Japanese animation) */
  langGenres?: { lang: string; genre: number }[];
  /** only keep films in these original languages */
  onlyLanguages?: string[];
  /** drop films released before this year */
  minYear?: number;
};

/** "Anti filters" — things the user never wants to see in a shortlist. */
export const ANTI_FILTERS: AntiFilter[] = [
  {
    id: "anime",
    label: "No anime",
    hint: "Japanese animation",
    keywords: [210024],
    langGenres: [{ lang: "ja", genre: 16 }],
  },
  {
    id: "bollywood",
    label: "No Bollywood",
    hint: "Hindi & Indian-language cinema",
    languages: ["hi", "ta", "te", "ml", "bn", "pa", "kn", "mr"],
  },
  {
    id: "korean",
    label: "No Korean",
    hint: "Korean films & K-dramas",
    languages: ["ko"],
  },
  { id: "animation", label: "No animation", hint: "Any animated film", genres: [16] },
  { id: "horror", label: "No horror", hint: "Keep it un-scary", genres: [27] },
  { id: "documentary", label: "No documentaries", hint: "Fiction only", genres: [99] },
  { id: "musical", label: "No musicals", hint: "No breaking into song", keywords: [4344] },
  {
    id: "subtitles",
    label: "No subtitles",
    hint: "English-language films only",
    onlyLanguages: ["en"],
  },
  { id: "old", label: "Nothing pre-1980", hint: "Modern films only", minYear: 1980 },
];
