import { supabase } from "@/integrations/supabase/client";
import { GENRES, type Recommendation } from "@/lib/moods";
import { FIXTURE_RATINGS } from "@/lib/ui-fixtures";
import { isUiPreview } from "@/lib/ui-preview";

export type RatingRow = {
  id: string;
  movie_id: number;
  title: string;
  poster: string | null;
  year: string | null;
  genre_ids: number[];
  rating: number | null;
  watched: boolean;
  created_at: string;
  /** "app" for stars given here, "letterboxd" for imported history */
  source?: string;
};

const NAME_TO_ID = new Map(GENRES.map((g) => [g.name.toLowerCase(), g.id]));

/** Recommendation carries genre names; ratings store ids so taste maths stays cheap. */
export function genreIdsFromNames(names: string[] | null | undefined): number[] {
  return (names ?? [])
    .map((n) => NAME_TO_ID.get(String(n).toLowerCase()))
    .filter((v): v is number => typeof v === "number");
}

export async function fetchRatings(): Promise<RatingRow[]> {
  if (isUiPreview()) return FIXTURE_RATINGS;
  const { data, error } = await supabase
    .from("ratings")
    .select("id, movie_id, title, poster, year, genre_ids, rating, watched, created_at, source")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as RatingRow[];
}

type RateInput = {
  userId: string;
  movie: Pick<Recommendation, "id" | "title" | "poster" | "year"> & { genres?: string[] };
  rating: number | null;
  watched?: boolean;
};

export async function rateMovie({ userId, movie, rating, watched = true }: RateInput) {
  const { error } = await supabase.from("ratings").upsert(
    {
      user_id: userId,
      movie_id: movie.id,
      title: movie.title,
      poster: movie.poster ?? null,
      year: movie.year ?? null,
      genre_ids: genreIdsFromNames(movie.genres),
      rating,
      watched,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,movie_id" },
  );
  if (error) throw error;
}

export async function clearRating(movieId: number) {
  const { error } = await supabase.from("ratings").delete().eq("movie_id", movieId);
  if (error) throw error;
}

export type Taste = {
  /** genre id -> affinity in -1..1 learned from your stars */
  byGenre: Record<number, number>;
  /** films already rated — never recommend them again */
  seen: number[];
  rated: number;
};

/**
 * 5 stars = +1, 3 = neutral, 1 = -1. Recent ratings count a little more, and a
 * genre needs a couple of data points before it can swing the ranking hard.
 */
export function buildTaste(rows: RatingRow[]): Taste {
  const acc = new Map<number, { sum: number; weight: number }>();
  rows.forEach((row, i) => {
    if (row.rating == null) return;
    const value = (row.rating - 3) / 2; // -1..1
    const recency = 1 / (1 + i * 0.08);
    for (const g of row.genre_ids ?? []) {
      const cur = acc.get(g) ?? { sum: 0, weight: 0 };
      cur.sum += value * recency;
      cur.weight += recency;
      acc.set(g, cur);
    }
  });

  const byGenre: Record<number, number> = {};
  for (const [g, { sum, weight }] of acc) {
    // Shrink toward neutral until there's enough evidence for that genre.
    byGenre[g] = Math.max(-1, Math.min(1, sum / (weight + 1.2)));
  }

  return {
    byGenre,
    seen: rows.map((r) => r.movie_id),
    rated: rows.filter((r) => r.rating != null).length,
  };
}
