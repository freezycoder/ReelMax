import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { allowCatalogueRequest } from "@/lib/rate-limit";

type Entry = { title: string; year: string | null; rating: number | null };

export type MatchResult = {
  matched: {
    movie_id: number;
    title: string;
    year: string | null;
    poster: string | null;
    genre_ids: number[];
    rating: number | null;
  }[];
  unmatched: { title: string; year: string | null }[];
  error?: string;
};

const IMG = "https://image.tmdb.org/t/p";

type TmdbSearchHit = {
  id?: number;
  title?: string;
  original_title?: string;
  release_date?: string;
  poster_path?: string | null;
  genre_ids?: number[];
};

type TmdbSearchResponse = {
  results?: TmdbSearchHit[];
};

/** Resolves Letterboxd rows (title + year) to TMDB films so ratings can be stored. */
export const matchLetterboxdFilms = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { entries: Entry[] }) => ({
    entries: (Array.isArray(input?.entries) ? input.entries : []).slice(0, 40).map((e) => ({
      title: String(e?.title ?? "").slice(0, 200),
      year: e?.year ? String(e.year).slice(0, 4) : null,
      rating:
        e?.rating == null || !Number.isFinite(Number(e.rating))
          ? null
          : Math.min(5, Math.max(1, Math.round(Number(e.rating)))),
    })),
  }))
  .handler(async ({ data }): Promise<MatchResult> => {
    if (!allowCatalogueRequest("letterboxd", 30, 60)) {
      return { matched: [], unmatched: [], error: "Too many requests. Try again in a moment." };
    }
    const key = process.env["TMDB_API_KEY"];
    if (!key) return { matched: [], unmatched: [], error: "Movie data isn't configured yet." };

    const matched: MatchResult["matched"] = [];
    const unmatched: MatchResult["unmatched"] = [];

    const lookup = async (entry: Entry) => {
      const params = new URLSearchParams({
        api_key: key,
        query: entry.title,
        include_adult: "false",
        language: "en-US",
      });
      if (entry.year) params.set("year", entry.year);
      try {
        const res = await fetch(`https://api.themoviedb.org/3/search/movie?${params}`);
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as TmdbSearchResponse;
        const results = Array.isArray(json.results) ? json.results : [];
        const wanted = entry.title.trim().toLowerCase();
        const hit =
          results.find(
            (r) =>
              String(r?.title ?? "").toLowerCase() === wanted ||
              String(r?.original_title ?? "").toLowerCase() === wanted,
          ) ?? results[0];
        if (!hit?.id) {
          unmatched.push({ title: entry.title, year: entry.year });
          return;
        }
        matched.push({
          movie_id: Number(hit.id),
          title: String(hit.title ?? entry.title),
          year: String(hit.release_date ?? "").slice(0, 4) || entry.year,
          poster: hit.poster_path ? `${IMG}/w342${hit.poster_path}` : null,
          genre_ids: Array.isArray(hit.genre_ids) ? hit.genre_ids.map(Number) : [],
          rating: entry.rating,
        });
      } catch {
        unmatched.push({ title: entry.title, year: entry.year });
      }
    };

    // Small concurrency so TMDB doesn't rate-limit a large export.
    const queue = [...data.entries];
    const workers = Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const next = queue.shift();
        if (!next) break;
        await lookup(next);
      }
    });
    await Promise.all(workers);

    return { matched, unmatched };
  });
