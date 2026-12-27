import { supabase } from "@/integrations/supabase/client";
import type { Recommendation } from "@/lib/moods";
import {
  addPreviewWatchlist,
  readPreviewWatchlist,
  removePreviewWatchlist,
} from "@/lib/preview-watchlist";
import { isUiPreview } from "@/lib/ui-preview";

export type WatchlistRow = {
  id: string;
  movie_id: number;
  title: string;
  year: string | null;
  poster: string | null;
  runtime: number | null;
  overview: string | null;
  tmdb_score: number | null;
  imdb: string | null;
  rotten_tomatoes: string | null;
  imdb_id: string | null;
  match_score: number | null;
  genres: string[];
  watched: boolean;
  created_at: string;
};

export async function fetchWatchlist(): Promise<WatchlistRow[]> {
  if (isUiPreview()) return readPreviewWatchlist();
  const { data, error } = await supabase
    .from("watchlist")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as WatchlistRow[];
}

export async function addToWatchlist(userId: string, movie: Recommendation) {
  if (isUiPreview()) {
    addPreviewWatchlist(movie);
    return;
  }
  const { error } = await supabase.from("watchlist").upsert(
    {
      user_id: userId,
      movie_id: movie.id,
      title: movie.title,
      year: movie.year ?? null,
      poster: movie.poster ?? null,
      runtime: movie.runtime ?? null,
      overview: movie.overview ?? null,
      tmdb_score: movie.tmdbScore ?? null,
      imdb: movie.imdb ?? null,
      rotten_tomatoes: movie.rottenTomatoes ?? null,
      imdb_id: movie.imdbId ?? null,
      match_score: movie.matchScore ?? null,
      genres: movie.genres ?? [],
    },
    { onConflict: "user_id,movie_id" },
  );
  if (error) throw error;
}

export async function removeFromWatchlist(movieId: number) {
  if (isUiPreview()) {
    removePreviewWatchlist(movieId);
    return;
  }
  const { error } = await supabase.from("watchlist").delete().eq("movie_id", movieId);
  if (error) throw error;
}

export async function toggleWatched(movieId: number, watched: boolean) {
  const { error } = await supabase.from("watchlist").update({ watched }).eq("movie_id", movieId);
  if (error) throw error;
}

export type Preferences = {
  mood: string | null;
  genres: number[];
  max_runtime: number;
  intensity: number;
};

export async function fetchPreferences(): Promise<Preferences | null> {
  if (isUiPreview()) return null;
  const { data, error } = await supabase
    .from("preferences")
    .select("mood, genres, max_runtime, intensity")
    .maybeSingle();
  if (error) throw error;
  return (data as Preferences | null) ?? null;
}

export async function savePreferences(userId: string, prefs: Preferences) {
  const { error } = await supabase
    .from("preferences")
    .upsert(
      { user_id: userId, ...prefs, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
  if (error) throw error;
}
