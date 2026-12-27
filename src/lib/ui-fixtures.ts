import type { Recommendation } from "@/lib/moods";
import type { RatingRow } from "@/lib/ratings";
import type { TasteCard } from "@/lib/taste.functions";
import type { WatchlistRow } from "@/lib/watchlist";

const IMG = "https://image.tmdb.org/t/p/w500";

/** Sample shortlist used when TMDB keys are missing in development. */
export const FIXTURE_RECOMMENDATIONS: Recommendation[] = [
  {
    id: 120467,
    mediaType: "movie",
    title: "The Grand Budapest Hotel",
    year: "2014",
    overview:
      "A legendary concierge and a lobby boy become friends as they race to recover a stolen painting and an enormous family fortune.",
    runtime: 99,
    poster: `${IMG}/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg`,
    backdrop: null,
    tmdbScore: 8.1,
    genres: ["Comedy", "Drama"],
    imdb: "8.1",
    rottenTomatoes: "92%",
    imdbId: "tt2278388",
    matchScore: 94,
    reasons: ["Fits a cozy evening", "Under your time window", "Strong audience scores"],
  },
  {
    id: 129,
    mediaType: "movie",
    title: "Spirited Away",
    year: "2001",
    overview:
      "A young girl wanders into a world of spirits and must find work to free herself and her parents.",
    runtime: 125,
    poster: `${IMG}/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg`,
    backdrop: null,
    tmdbScore: 8.5,
    genres: ["Animation", "Family", "Fantasy"],
    imdb: "8.6",
    rottenTomatoes: "97%",
    imdbId: "tt0245429",
    matchScore: 91,
    reasons: ["Warm and strange in equal measure", "Highly rated", "Fits the mood"],
  },
  {
    id: 496243,
    mediaType: "movie",
    title: "Parasite",
    year: "2019",
    overview:
      "A poor family schemes to become employed by a wealthy household, and the two worlds collide.",
    runtime: 132,
    poster: `${IMG}/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg`,
    backdrop: null,
    tmdbScore: 8.5,
    genres: ["Comedy", "Thriller", "Drama"],
    imdb: "8.5",
    rottenTomatoes: "99%",
    imdbId: "tt6751668",
    matchScore: 88,
    reasons: ["Sharp social thriller", "Highly rated"],
  },
  {
    id: 11,
    mediaType: "movie",
    title: "Star Wars",
    year: "1977",
    overview:
      "A farm boy joins a princess, a pilot and an old knight to fight an empire and rescue the galaxy.",
    runtime: 121,
    poster: `${IMG}/6FfCtAuVAW8XJjZ7eWeLibRLWTw.jpg`,
    backdrop: null,
    tmdbScore: 8.2,
    genres: ["Adventure", "Action", "Sci-Fi"],
    imdb: "8.6",
    rottenTomatoes: "93%",
    imdbId: "tt0076759",
    matchScore: 84,
    reasons: ["Inspired adventure", "Crowd-pleasing story"],
  },
  {
    id: 76341,
    mediaType: "movie",
    title: "Mad Max: Fury Road",
    year: "2015",
    overview:
      "In a desert wasteland, Max teams with Furiosa to flee a warlord and reach the Green Place.",
    runtime: 120,
    poster: `${IMG}/8tZYtuWezp8JbcsvHYO0O46tFbo.jpg`,
    backdrop: null,
    tmdbScore: 7.6,
    genres: ["Action", "Adventure", "Sci-Fi"],
    imdb: "8.1",
    rottenTomatoes: "97%",
    imdbId: "tt1392190",
    matchScore: 82,
    reasons: ["Pulse-racing tension", "Fits the time window"],
  },
  {
    id: 335984,
    mediaType: "movie",
    title: "Blade Runner 2049",
    year: "2017",
    overview:
      "A young blade runner unearths a secret that could plunge society into chaos and leads him to a former officer.",
    runtime: 164,
    poster: `${IMG}/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg`,
    backdrop: null,
    tmdbScore: 7.5,
    genres: ["Sci-Fi", "Drama", "Mystery"],
    imdb: "8.0",
    rottenTomatoes: "88%",
    imdbId: "tt1856101",
    matchScore: 80,
    reasons: ["Curious, large-scale story", "High ratings"],
  },
];

export const FIXTURE_WATCHLIST: WatchlistRow[] = FIXTURE_RECOMMENDATIONS.slice(0, 3).map(
  (movie, i) => ({
    id: `preview-${movie.id}`,
    movie_id: movie.id,
    title: movie.title,
    year: movie.year,
    poster: movie.poster,
    runtime: movie.runtime,
    overview: movie.overview,
    tmdb_score: movie.tmdbScore,
    imdb: movie.imdb,
    rotten_tomatoes: movie.rottenTomatoes,
    imdb_id: movie.imdbId,
    match_score: movie.matchScore,
    genres: movie.genres,
    watched: i === 2,
    created_at: `2026-01-0${i + 1}T00:00:00.000Z`,
  }),
);

export const FIXTURE_RATINGS: RatingRow[] = [
  {
    id: "r1",
    movie_id: 120467,
    title: "The Grand Budapest Hotel",
    poster: FIXTURE_RECOMMENDATIONS[0]!.poster,
    year: "2014",
    genre_ids: [35, 18],
    rating: 5,
    watched: true,
    created_at: "2026-01-01T00:00:00.000Z",
    source: "letterboxd",
  },
  {
    id: "r2",
    movie_id: 129,
    title: "Spirited Away",
    poster: FIXTURE_RECOMMENDATIONS[1]!.poster,
    year: "2001",
    genre_ids: [16, 10751, 14],
    rating: 5,
    watched: true,
    created_at: "2026-01-02T00:00:00.000Z",
    source: "letterboxd",
  },
  {
    id: "r3",
    movie_id: 496243,
    title: "Parasite",
    poster: FIXTURE_RECOMMENDATIONS[2]!.poster,
    year: "2019",
    genre_ids: [35, 53, 18],
    rating: 4,
    watched: true,
    created_at: "2026-01-03T00:00:00.000Z",
    source: "app",
  },
];

export const FIXTURE_TASTE_DECK: TasteCard[] = [
  {
    id: -1396,
    title: "Breaking Bad",
    year: "2008",
    poster: `${IMG}/ggFHVNu6YYI5L9pCfOacjizRGt.jpg`,
    genres: ["Drama", "Crime"],
  },
  {
    id: -1399,
    title: "Game of Thrones",
    year: "2011",
    poster: `${IMG}/7WUHnWGx5OO145IRxPDUkQSh4C7.jpg`,
    genres: ["Drama", "Fantasy"],
  },
  {
    id: -1668,
    title: "Friends",
    year: "1994",
    poster: `${IMG}/2koX1xLkpTQM4IZebYvKysFW1Nh.jpg`,
    genres: ["Comedy"],
  },
];

export function fixturesEnabled(): boolean {
  // Sample listings stay available until a TMDB key is present, including production.
  return !process.env["TMDB_API_KEY"] || process.env["REELMAX_FIXTURES"] === "1";
}
