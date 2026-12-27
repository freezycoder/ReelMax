import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bookmark, BookmarkCheck, Clapperboard } from "lucide-react";

import { StarRating, ratingLabel } from "@/components/StarRating";
import { cn } from "@/lib/utils";
import type { Recommendation } from "@/lib/moods";

function runtimeLabel(movie: Recommendation) {
  if (!movie.runtime) return null;
  if (movie.mediaType === "tv") return `${movie.runtime}m/ep`;
  return `${movie.runtime}m`;
}

export function MovieCard({
  movie,
  signedIn,
  saved,
  onSave,
  myRating,
  onRate,
}: {
  movie: Recommendation;
  index?: number;
  signedIn: boolean;
  saved: boolean;
  onSave: () => void;
  myRating: number | null;
  onRate: (rating: number | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const runtime = runtimeLabel(movie);

  return (
    <article className="grid grid-cols-[5.5rem_1fr] gap-4 border-t border-border py-5 sm:grid-cols-[7.5rem_1fr] sm:gap-6">
      <div className="poster-frame relative aspect-[2/3]">
        {movie.poster ? (
          <img
            src={movie.poster}
            alt={`${movie.title} poster`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-foreground">
            <Clapperboard className="h-6 w-6" />
          </div>
        )}
      </div>

      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[1.85rem] leading-[0.95] sm:text-[2.35rem]">
            {movie.title}
          </h3>
          {signedIn ? (
            <button
              onClick={onSave}
              aria-pressed={saved}
              aria-label={
                saved ? `Remove ${movie.title} from watchlist` : `Save ${movie.title} to watchlist`
              }
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center",
                saved ? "text-accent" : "text-foreground",
              )}
            >
              {saved ? <BookmarkCheck className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
            </button>
          ) : (
            <Link
              to="/auth"
              aria-label="Sign in to save films"
              className="flex h-11 w-11 shrink-0 items-center justify-center text-foreground"
            >
              <Bookmark className="h-5 w-5" />
            </Link>
          )}
        </div>

        <p className="figure mt-2 text-[0.8rem] leading-snug text-foreground sm:text-sm">
          {[
            movie.year,
            runtime,
            movie.matchScore != null ? `${movie.matchScore}%` : null,
            movie.tmdbScore != null ? `TMDB ${movie.tmdbScore}` : null,
            movie.imdb ? `IMDb ${movie.imdb}` : null,
            movie.rottenTomatoes ? `RT ${movie.rottenTomatoes}` : null,
          ]
            .filter(Boolean)
            .join("  ·  ")}
        </p>

        {movie.genres.length > 0 && (
          <p className="mt-1 text-base text-foreground">{movie.genres.slice(0, 3).join(", ")}</p>
        )}

        <p className={cn("mt-3 max-w-2xl text-base", !open && "line-clamp-2")}>{movie.overview}</p>
        {movie.overview.length > 140 && (
          <button
            onClick={() => setOpen((o) => !o)}
            className="mt-1 min-h-11 text-base underline-offset-4 hover:underline"
          >
            {open ? "Less" : "More"}
          </button>
        )}

        <div className="mt-2">
          {signedIn ? (
            <div className="flex flex-wrap items-center gap-3">
              <StarRating value={myRating} onChange={onRate} size="sm" />
              {myRating ? <span className="text-base">{ratingLabel(myRating)}</span> : null}
            </div>
          ) : (
            <Link
              to="/auth"
              className="inline-flex min-h-11 items-center text-base hover:underline"
            >
              Sign in to rate
            </Link>
          )}
        </div>

        {movie.imdbId && (
          <a
            href={`https://www.imdb.com/title/${movie.imdbId}/`}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex min-h-11 items-center text-base hover:underline"
          >
            IMDb
          </a>
        )}
      </div>
    </article>
  );
}
