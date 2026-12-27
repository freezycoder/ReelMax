import { describe, expect, test } from "bun:test";

import { buildTaste, genreIdsFromNames, type RatingRow } from "./ratings";

function row(
  partial: Partial<RatingRow> & Pick<RatingRow, "movie_id" | "genre_ids" | "rating">,
): RatingRow {
  return {
    id: String(partial.movie_id),
    title: "Film",
    poster: null,
    year: "2020",
    watched: true,
    created_at: "2026-01-01",
    ...partial,
  };
}

describe("taste profile", () => {
  test("genreIdsFromNames maps display names to TMDB ids", () => {
    expect(genreIdsFromNames(["Comedy", "sci-fi", "Unknown"])).toEqual([35, 878]);
  });

  test("high ratings pull genre affinity positive and low ratings pull it negative", () => {
    const taste = buildTaste([
      row({ movie_id: 1, genre_ids: [35], rating: 5 }),
      row({ movie_id: 2, genre_ids: [35], rating: 5 }),
      row({ movie_id: 3, genre_ids: [27], rating: 1 }),
      row({ movie_id: 4, genre_ids: [27], rating: 1 }),
    ]);

    expect(taste.rated).toBe(4);
    expect(taste.seen).toEqual([1, 2, 3, 4]);
    expect(taste.byGenre[35]).toBeGreaterThan(0);
    expect(taste.byGenre[27]).toBeLessThan(0);
  });
});
