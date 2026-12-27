import { FIXTURE_WATCHLIST } from "@/lib/ui-fixtures";
import type { Recommendation } from "@/lib/moods";
import type { WatchlistRow } from "@/lib/watchlist";

let previewRows: WatchlistRow[] | null = null;

function rows() {
  if (!previewRows) previewRows = FIXTURE_WATCHLIST.map((row) => ({ ...row }));
  return previewRows;
}

export function readPreviewWatchlist(): WatchlistRow[] {
  return rows().map((row) => ({ ...row }));
}

export function addPreviewWatchlist(movie: Recommendation) {
  const list = rows();
  if (list.some((row) => row.movie_id === movie.id)) return;
  list.unshift({
    id: `preview-${movie.id}`,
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
    watched: false,
    created_at: new Date().toISOString(),
  });
}

export function removePreviewWatchlist(movieId: number) {
  previewRows = rows().filter((row) => row.movie_id !== movieId);
}
