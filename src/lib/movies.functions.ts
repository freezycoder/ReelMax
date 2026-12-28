import { createServerFn } from "@tanstack/react-start";
import type { Recommendation } from "./moods";
import { allowCatalogueRequest } from "./rate-limit";
import { recommendCore } from "./recommend.server";
import { FIXTURE_RECOMMENDATIONS, fixturesEnabled } from "./ui-fixtures";

type Input = {
  mood: string | null;
  genres: number[];
  maxRuntime: number;
  intensity: number;
  taste?: Record<number, number>;
  exclude?: number[];
  tasteOnly?: boolean;
  favorites?: number[];
  excludeTags?: string[];
  kind?: "movie" | "tv" | "both";
};

export const recommendMovies = createServerFn({ method: "POST" })
  .inputValidator((input: Input) => ({
    mood: typeof input?.mood === "string" ? input.mood : null,
    genres: Array.isArray(input?.genres)
      ? input.genres.slice(0, 8).map(Number).filter(Number.isFinite)
      : [],
    maxRuntime: Math.min(Math.max(Number(input?.maxRuntime) || 400, 40), 400),
    intensity: Math.min(5, Math.max(1, Math.round(Number(input?.intensity) || 3))),
    ...(input?.taste && typeof input.taste === "object"
      ? {
          taste: Object.entries(input.taste)
            .slice(0, 40)
            .reduce<Record<number, number>>((acc, [k, v]) => {
              acc[Number(k)] = Math.max(-1, Math.min(1, Number(v) || 0));
              return acc;
            }, {}),
        }
      : {}),
    exclude: Array.isArray(input?.exclude)
      ? input.exclude.slice(0, 800).map(Number).filter(Number.isFinite)
      : [],
    tasteOnly: !!input?.tasteOnly,
    favorites: Array.isArray(input?.favorites)
      ? input.favorites.slice(0, 12).map(Number).filter(Number.isFinite)
      : [],
    excludeTags: Array.isArray(input?.excludeTags)
      ? input.excludeTags.slice(0, 12).map(String)
      : [],
    kind: input?.kind === "tv" || input?.kind === "both" ? input.kind : ("movie" as const),
  }))
  .handler(async ({ data }): Promise<{ results: Recommendation[]; error?: string }> => {
    if (!allowCatalogueRequest("recommend", 20, 120)) {
      return { results: [], error: "Too many requests. Try again in a moment." };
    }
    if (!process.env["TMDB_API_KEY"] && fixturesEnabled()) {
      return { results: FIXTURE_RECOMMENDATIONS.slice(0, 9) };
    }
    return recommendCore(data);
  });
