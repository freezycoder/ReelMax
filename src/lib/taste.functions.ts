import { createServerFn } from "@tanstack/react-start";
import { GENRES } from "./moods";
import { allowCatalogueRequest } from "./rate-limit";
import { fromTvGenres } from "./recommend.server";
import { FIXTURE_TASTE_DECK, fixturesEnabled } from "./ui-fixtures";

export type TasteCard = {
  id: number;
  title: string;
  year: string;
  poster: string | null;
  genres: string[];
};

type TmdbTvHit = {
  id?: number;
  name?: string;
  first_air_date?: string;
  poster_path?: string | null;
  genre_ids?: number[];
};

const MOVIE_TO_TV: Record<number, number> = {
  28: 10759,
  12: 10759,
  878: 10765,
  14: 10765,
  10752: 10768,
};

/** Well-known series the user has likely seen, biased toward genres of films they loved. */
export const fetchTasteDeck = createServerFn({ method: "POST" })
  .inputValidator((i: { page?: number; exclude?: number[]; likedGenres?: number[] }) => ({
    page: Math.min(20, Math.max(1, Math.round(Number(i?.page) || 1))),
    exclude: Array.isArray(i?.exclude) ? i.exclude.slice(0, 1000).map(Number) : [],
    likedGenres: Array.isArray(i?.likedGenres) ? i.likedGenres.slice(0, 4).map(Number) : [],
  }))
  .handler(async ({ data }): Promise<{ cards: TasteCard[]; error?: string }> => {
    if (!allowCatalogueRequest("taste", 30, 120)) {
      return { cards: [], error: "Too many requests. Try again in a moment." };
    }
    const key = process.env["TMDB_API_KEY"];
    if (!key && fixturesEnabled()) return { cards: FIXTURE_TASTE_DECK };
    if (!key) return { cards: [], error: "Movie data isn't configured yet." };
    const base = {
      api_key: key,
      language: "en-US",
      sort_by: "vote_count.desc",
      include_adult: "false",
    };
    const tvGenres = [...new Set(data.likedGenres.map((g) => MOVIE_TO_TV[g] ?? g))];
    const urls = [new URLSearchParams({ ...base, page: String(data.page) })];
    if (tvGenres.length)
      urls.push(
        new URLSearchParams({ ...base, page: String(data.page), with_genres: tvGenres.join("|") }),
      );
    try {
      const lists = await Promise.all(
        urls.map(async (p) => {
          const r = await fetch(`https://api.themoviedb.org/3/discover/tv?${p}`);
          return r.ok ? ((await r.json())?.results ?? []) : [];
        }),
      );
      const excluded = new Set(data.exclude);
      const seen = new Set<number>();
      // interleave liked-genre picks with all-time popular ones
      const merged: TmdbTvHit[] = [];
      const [a = [], b = []] = lists;
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        const fromPopular = b[i];
        const fromLiked = a[i];
        if (fromPopular) merged.push(fromPopular);
        if (fromLiked) merged.push(fromLiked);
      }
      const cards = merged
        .filter((s) => {
          if (!s.id || excluded.has(-s.id) || seen.has(s.id)) return false;
          seen.add(s.id);
          return true;
        })
        .slice(0, 12)
        .map((s) => ({
          id: -(s.id ?? 0),
          title: s.name ?? "",
          year: s.first_air_date ? String(s.first_air_date).slice(0, 4) : "",
          poster: s.poster_path ? `https://image.tmdb.org/t/p/w342${s.poster_path}` : null,
          genres: fromTvGenres(s.genre_ids ?? [])
            .map((g) => GENRES.find((x) => x.id === g)?.name)
            .filter(Boolean) as string[],
        }));
      return { cards };
    } catch {
      return { cards: [], error: "Couldn't reach the movie database." };
    }
  });
