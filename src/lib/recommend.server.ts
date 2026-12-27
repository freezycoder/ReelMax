import type { Recommendation } from "./moods";
import { ANTI_FILTERS, MOODS } from "./moods";
import { rank, sortByMatch } from "./ranking";

export type RecommendInput = {
  mood: string | null;
  genres: number[];
  maxRuntime: number;
  intensity: number;
  /** learned genre affinity (-1..1) from the signed-in user's own ratings */
  taste?: Record<number, number>;
  /** movie ids the user already rated/watched — never recommend them again */
  exclude?: number[];
  /** history mode: ignore mood/genres, build the pool from watch history alone */
  tasteOnly?: boolean;
  /** ids of the films the user rated highest — seeds TMDB "more like this" */
  favorites?: number[];
  /** ids from ANTI_FILTERS — things the user never wants recommended */
  excludeTags?: string[];
  /** what to recommend: films, series, or a mix */
  kind?: "movie" | "tv" | "both";
};

/** Series are stored with negative ids so they never collide with film ids. */
const MOVIE_TO_TV: Record<number, number[]> = {
  28: [10759],
  12: [10759],
  878: [10765],
  14: [10765],
  10752: [10768],
  53: [80, 9648],
  27: [9648],
  10749: [18],
  36: [99, 18],
  10402: [18],
};
const TV_TO_MOVIE: Record<number, number[]> = {
  10759: [28, 12],
  10765: [878, 14],
  10768: [10752],
  10762: [10751],
};
const TV_ONLY = new Set([10759, 10765, 10768, 10762, 10763, 10764, 10766, 10767, 10770]);
const toTvGenres = (ids: number[]) => [
  ...new Set(ids.flatMap((g) => MOVIE_TO_TV[g] ?? [g]).filter((g) => g !== 10770)),
];
/** "without" lists only map exact matches so we don't over-block series */
const toTvWithout = (ids: number[]) => [
  ...new Set(ids.flatMap((g) => (MOVIE_TO_TV[g] ? [] : [g]))),
];
export const fromTvGenres = (ids: number[]) => [
  ...new Set(ids.flatMap((g) => TV_TO_MOVIE[g] ?? (TV_ONLY.has(g) ? [] : [g]))),
];

const IMG = "https://image.tmdb.org/t/p";

type TmdbMedia = "movie" | "tv";

type TmdbListItem = {
  id: number;
  genre_ids?: number[] | undefined;
  original_language?: string | undefined;
  release_date?: string | undefined;
  first_air_date?: string | undefined;
  vote_average?: number | undefined;
  vote_count?: number | undefined;
};

type NormalizedCandidate = TmdbListItem & {
  media: TmdbMedia;
  key: number;
  genre_ids: number[];
};

type TmdbGenre = { id: number; name: string };

type TmdbDetail = {
  id: number;
  title?: string | undefined;
  name?: string | undefined;
  overview?: string | undefined;
  runtime?: number | null | undefined;
  vote_average?: number | undefined;
  vote_count?: number | undefined;
  poster_path?: string | null | undefined;
  backdrop_path?: string | null | undefined;
  original_language?: string | undefined;
  release_date?: string | undefined;
  first_air_date?: string | undefined;
  imdb_id?: string | null | undefined;
  genres?: TmdbGenre[] | undefined;
  number_of_seasons?: number | null | undefined;
  episode_run_time?: number[] | undefined;
  last_episode_to_air?: { runtime?: number | null | undefined } | undefined;
  external_ids?: { imdb_id?: string | null | undefined } | undefined;
};

type OmdbRating = { Source?: string; Value?: string };

type OmdbResponse = {
  Response?: string;
  imdbRating?: string;
  Ratings?: OmdbRating[];
};

export async function recommendCore(
  data: RecommendInput,
): Promise<{ results: Recommendation[]; error?: string }> {
  const tmdbKey = process.env["TMDB_API_KEY"];
  const omdbKey = process.env["OMDB_API_KEY"];
  if (!tmdbKey) return { results: [], error: "Movie data isn't configured yet." };

  const anti = ANTI_FILTERS.filter((f) => (data.excludeTags ?? []).includes(f.id));
  const antiGenres = anti.flatMap((f) => f.genres ?? []);
  const antiKeywords = anti.flatMap((f) => f.keywords ?? []);
  const antiLanguages = new Set(anti.flatMap((f) => f.languages ?? []));
  const antiLangGenres = anti.flatMap((f) => f.langGenres ?? []);
  const onlyLanguages = anti.flatMap((f) => f.onlyLanguages ?? []);
  const minYear = anti.reduce((acc, f) => Math.max(acc, f.minYear ?? 0), 0);

  /** true when a film breaks one of the user's anti filters */
  const blocked = (lang: string | undefined, genreIds: number[], year: string) => {
    const l = lang ?? "";
    if (antiLanguages.has(l)) return true;
    if (onlyLanguages.length && l && !onlyLanguages.includes(l)) return true;
    if (antiGenres.some((g) => genreIds.includes(g))) return true;
    if (antiLangGenres.some((x) => x.lang === l && genreIds.includes(x.genre))) return true;
    if (minYear && year && Number(year) < minYear) return true;
    return false;
  };

  const taste = data.taste ?? {};
  const tasteOnly = !!data.tasteOnly;
  const lovedGenres = Object.entries(taste)
    .filter(([, v]) => v > 0.15)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([k]) => Number(k));
  const dislikedGenres = Object.entries(taste)
    .filter(([, v]) => v < -0.3)
    .map(([k]) => Number(k));

  const mood = tasteOnly ? null : (MOODS.find((m) => m.id === data.mood) ?? null);
  // Explicit genres are the hard filter; the mood only widens the candidate pool.
  const filterGenres = tasteOnly
    ? lovedGenres
    : data.genres.length
      ? data.genres
      : (mood?.genres ?? []);
  // At high intensity the mood's clashing genres are excluded even when genres are picked.
  const avoid = tasteOnly
    ? dislikedGenres
    : data.genres.length && data.intensity < 4
      ? []
      : (mood?.avoid ?? []);
  // Loose = cast a wider net on ratings; strict = keep the pool tight to the mood.
  const minVotes = tasteOnly
    ? "300"
    : data.intensity >= 4
      ? "500"
      : data.intensity <= 2
        ? "200"
        : "300";

  const kind = data.kind ?? "movie";
  const medias: ("movie" | "tv")[] = kind === "both" ? ["movie", "tv"] : [kind];

  const buildParams = (media: "movie" | "tv", page: number, sortBy: string) => {
    const p = new URLSearchParams({
      api_key: tmdbKey,
      language: "en-US",
      sort_by: sortBy,
      "vote_count.gte": minVotes,
      include_adult: "false",
      "with_runtime.gte": "40",
      page: String(page),
    });
    if (data.maxRuntime < 400) p.set("with_runtime.lte", String(data.maxRuntime + 10));
    if (media === "tv") {
      p.set("vote_count.gte", String(Math.round(Number(minVotes) / 3)));
      p.delete("with_runtime.gte");
      p.set("with_runtime.gte", "15");
    }
    const wg = media === "tv" ? toTvGenres(filterGenres) : filterGenres;
    if (wg.length) p.set("with_genres", wg.join("|"));
    const rawWithout = [...new Set([...avoid, ...antiGenres])];
    const without = media === "tv" ? toTvWithout(rawWithout) : rawWithout;
    if (without.length) p.set("without_genres", without.join(","));
    if (antiKeywords.length) p.set("without_keywords", antiKeywords.join(","));
    return p;
  };

  // Pull a wider candidate pool from two orderings so ranking has room to work.
  const pages = medias.flatMap((media) => [
    { media, p: buildParams(media, 1, "vote_average.desc") },
    { media, p: buildParams(media, 2, "vote_average.desc") },
    { media, p: buildParams(media, 1, "popularity.desc") },
  ]);

  const norm = (m: TmdbListItem, media: TmdbMedia): NormalizedCandidate => ({
    ...m,
    media,
    key: media === "tv" ? -m.id : m.id,
    genre_ids: media === "tv" ? fromTvGenres(m.genre_ids ?? []) : (m.genre_ids ?? []),
    release_date: media === "tv" ? m.first_air_date : m.release_date,
  });

  let candidates: NormalizedCandidate[] = [];
  try {
    const pool = await Promise.all(
      pages.map(async ({ media, p }) => {
        const res = await fetch(`https://api.themoviedb.org/3/discover/${media}?${p}`);
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as { results?: TmdbListItem[] };
        return (json.results ?? []).map((m) => norm(m, media));
      }),
    );
    candidates = pool.flat();

    // History mode also mines "more like this" from the films you rated highest.
    if (tasteOnly && data.favorites?.length) {
      const seeded = await Promise.all(
        data.favorites.slice(0, 6).map(async (fav) => {
          try {
            const media = fav < 0 ? "tv" : "movie";
            const r = await fetch(
              `https://api.themoviedb.org/3/${media}/${Math.abs(fav)}/recommendations?api_key=${tmdbKey}&language=en-US&page=1`,
            );
            if (!r.ok) return [];
            const json = (await r.json()) as { results?: TmdbListItem[] };
            return (json.results ?? [])
              .slice(0, 12)
              .map((m) => norm(m, media))
              .filter((m) => medias.includes(m.media));
          } catch {
            return [];
          }
        }),
      );
      candidates = candidates.concat(seeded.flat());
    }
  } catch {
    return { results: [], error: "Couldn't reach the movie database. Try again." };
  }

  // De-duplicate, then pre-rank on the cheap signals before spending detail calls.
  const seen = new Set<number>();
  const excluded = new Set(data.exclude ?? []);
  const unique = candidates.filter((m) => {
    if (!m?.id || seen.has(m.key) || excluded.has(m.key)) return false;
    if (
      blocked(
        m.original_language,
        m.genre_ids ?? [],
        m.release_date ? String(m.release_date).slice(0, 4) : "",
      )
    )
      return false;
    seen.add(m.key);
    return true;
  });

  const preRanked = unique
    .map((m) => ({
      movie: m,
      pre: rank(
        {
          genreIds: m.genre_ids ?? [],
          runtime: null,
          tmdbScore: m.vote_average ?? 0,
          tmdbVotes: m.vote_count ?? 0,
          imdb: null,
          rottenTomatoes: null,
          year: m.release_date ? String(m.release_date).slice(0, 4) : "",
        },
        data,
      ).matchScore,
    }))
    .sort((a, b) => b.pre - a.pre);
  const shortlist = (
    kind === "both"
      ? [
          ...preRanked.filter((x) => x.movie.media === "movie").slice(0, 10),
          ...preRanked.filter((x) => x.movie.media === "tv").slice(0, 10),
        ]
      : preRanked.slice(0, 15)
  ).map((x) => ({ id: x.movie.id as number, media: x.movie.media as "movie" | "tv" }));

  const detailed = await Promise.all(
    shortlist.map(async ({ id, media }): Promise<Recommendation | null> => {
      try {
        const r = await fetch(
          `https://api.themoviedb.org/3/${media}/${id}?api_key=${tmdbKey}&language=en-US${media === "tv" ? "&append_to_response=external_ids" : ""}`,
        );
        if (!r.ok) return null;
        const raw = (await r.json()) as TmdbDetail;
        const m: TmdbDetail =
          media === "tv"
            ? {
                ...raw,
                title: raw.name,
                release_date: raw.first_air_date,
                imdb_id: raw.external_ids?.imdb_id ?? null,
                runtime: raw.episode_run_time?.[0] ?? raw.last_episode_to_air?.runtime ?? null,
              }
            : raw;

        let imdb: string | null = null;
        let rottenTomatoes: string | null = null;
        if (omdbKey && m.imdb_id) {
          try {
            const o = await fetch(
              `https://www.omdbapi.com/?apikey=${omdbKey}&i=${m.imdb_id}&tomatoes=true`,
            );
            const od = (await o.json()) as OmdbResponse;
            if (od?.Response === "True") {
              imdb = od.imdbRating && od.imdbRating !== "N/A" ? od.imdbRating : null;
              const rt = (od.Ratings ?? []).find((x) => x.Source === "Rotten Tomatoes");
              rottenTomatoes = rt?.Value ?? null;
            }
          } catch {
            /* ratings are optional */
          }
        }

        const rawIds: number[] = (m.genres ?? []).map((g) => g.id);
        const genreIds = media === "tv" ? fromTvGenres(rawIds) : rawIds;
        const year = m.release_date ? String(m.release_date).slice(0, 4) : "";
        if (blocked(m.original_language, genreIds, year)) return null;
        const { matchScore, reasons } = rank(
          {
            genreIds,
            runtime: m.runtime ?? null,
            tmdbScore: m.vote_average ?? 0,
            tmdbVotes: m.vote_count ?? 0,
            imdb,
            rottenTomatoes,
            year,
          },
          data,
        );

        return {
          id: media === "tv" ? -m.id : m.id,
          mediaType: media,
          seasons: media === "tv" ? (m.number_of_seasons ?? null) : null,
          title: m.title ?? "",
          year,
          overview: m.overview ?? "",
          runtime: m.runtime ?? null,
          poster: m.poster_path ? `${IMG}/w500${m.poster_path}` : null,
          backdrop: m.backdrop_path ? `${IMG}/w1280${m.backdrop_path}` : null,
          tmdbScore: Math.round((m.vote_average ?? 0) * 10) / 10,
          genres: (m.genres ?? []).map((g) => g.name),
          imdb,
          rottenTomatoes,
          imdbId: m.imdb_id ?? null,
          matchScore,
          reasons,
        };
      } catch {
        return null;
      }
    }),
  );

  const hardLimit = data.maxRuntime >= 400 ? Infinity : data.maxRuntime;
  const fitting = sortByMatch(
    (detailed.filter(Boolean) as Recommendation[]).filter(
      (m) => !m.runtime || m.runtime <= hardLimit,
    ),
  );
  // "Both" keeps a real mix instead of letting one type crowd out the other.
  const results =
    kind === "both"
      ? sortByMatch([
          ...fitting.filter((m) => m.mediaType === "movie").slice(0, 5),
          ...fitting.filter((m) => m.mediaType === "tv").slice(0, 4),
        ])
      : fitting.slice(0, 9);

  return { results };
}
