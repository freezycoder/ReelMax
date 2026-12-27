import { describe, expect, test } from "bun:test";

import type { Recommendation } from "./moods";
import {
  genreScore,
  moodScore,
  parseImdb,
  parsePercent,
  qualityScore,
  rank,
  sortByMatch,
  tasteScore,
  timeScore,
  type MovieFacts,
} from "./ranking";

const cozyFamily: MovieFacts = {
  genreIds: [10751, 35],
  runtime: 95,
  tmdbScore: 7.4,
  tmdbVotes: 2400,
  imdb: "7.6",
  rottenTomatoes: "88%",
  year: "2022",
};

const horror: MovieFacts = {
  genreIds: [27, 53],
  runtime: 102,
  tmdbScore: 6.8,
  tmdbVotes: 1800,
  imdb: "6.9",
  rottenTomatoes: "71%",
  year: "2021",
};

describe("score parsers", () => {
  test("parsePercent reads Rotten Tomatoes strings", () => {
    expect(parsePercent("87%")).toBeCloseTo(0.87);
    expect(parsePercent(null)).toBeNull();
  });

  test("parseImdb maps a 10-point score onto 0..1", () => {
    expect(parseImdb("7.8")).toBeCloseTo(0.78);
    expect(parseImdb(null)).toBeNull();
  });
});

describe("mood and ranking", () => {
  test("a cozy family comedy outranks horror for the cozy mood", () => {
    const cozy = moodScore(cozyFamily.genreIds, "cozy", 3);
    const clash = moodScore(horror.genreIds, "cozy", 3);
    expect(cozy.score).toBeGreaterThan(clash.score);
    expect(cozy.matched).toContain(10751);
  });

  test("strict intensity punishes a clashing genre harder than loose intensity", () => {
    const mixed = [10751, 27];
    const loose = moodScore(mixed, "cozy", 1);
    const strict = moodScore(mixed, "cozy", 5);
    expect(strict.score).toBeLessThan(loose.score);
  });

  test("rank scores a mood-fitting film higher than a clash", () => {
    const input = { mood: "cozy", genres: [] as number[], maxRuntime: 110, intensity: 4 };
    const fit = rank(cozyFamily, input);
    const miss = rank(horror, input);
    expect(fit.matchScore).toBeGreaterThan(miss.matchScore);
    expect(fit.reasons.some((r) => r.toLowerCase().includes("cozy"))).toBe(true);
  });

  test("taste-only mode ignores mood and leans on learned genre affinity", () => {
    const liked = rank(cozyFamily, {
      mood: null,
      genres: [],
      maxRuntime: 110,
      tasteOnly: true,
      taste: { 10751: 0.8, 35: 0.6 },
    });
    const disliked = rank(horror, {
      mood: null,
      genres: [],
      maxRuntime: 110,
      tasteOnly: true,
      taste: { 10751: 0.8, 35: 0.6, 27: -0.7, 53: -0.4 },
    });
    expect(liked.matchScore).toBeGreaterThan(disliked.matchScore);
  });

  test("sortByMatch orders by match score, then TMDB score", () => {
    const a = { matchScore: 80, tmdbScore: 7 } as Recommendation;
    const b = { matchScore: 90, tmdbScore: 6 } as Recommendation;
    const c = { matchScore: 90, tmdbScore: 8 } as Recommendation;
    expect(sortByMatch([a, b, c]).map((m) => m.tmdbScore)).toEqual([8, 6, 7]);
  });
});

describe("supporting scores", () => {
  test("genreScore is zero when none of the selected genres match", () => {
    expect(genreScore([27], [35, 10751]).score).toBe(0);
  });

  test("timeScore prefers a runtime that fills most of the window", () => {
    expect(timeScore(100, 110)).toBeGreaterThan(timeScore(50, 110));
    expect(timeScore(140, 110)).toBeLessThan(timeScore(100, 110));
  });

  test("tasteScore stays neutral without ratings and rises with liked genres", () => {
    expect(tasteScore([35], undefined).score).toBe(0.6);
    expect(tasteScore([35], { 35: 0.8 }).score).toBeGreaterThan(0.6);
  });

  test("qualityScore rewards agreement across TMDB, IMDb and RT", () => {
    const agreed = qualityScore(cozyFamily);
    const thin = qualityScore({
      ...cozyFamily,
      tmdbVotes: 12,
      imdb: "4.0",
      rottenTomatoes: "30%",
    });
    expect(agreed).toBeGreaterThan(thin);
  });
});
