import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bookmark, BookmarkCheck, Clapperboard, Star } from "lucide-react";

import { StarRating, ratingLabel } from "@/components/StarRating";
import { cn } from "@/lib/utils";
import type { Recommendation } from "@/lib/moods";

export function MovieCard({
  movie,
  index,
  signedIn,
  saved,
  onSave,
  myRating,
  onRate,
}: {
  movie: Recommendation;
  index: number;
  signedIn: boolean;
  saved: boolean;
  onSave: () => void;
  myRating: number | null;
  onRate: (rating: number | null) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <article
      className="rise-in flex flex-col"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <div className="poster-frame relative aspect-[2/3]">
        {movie.poster ? (
          <img
            src={movie.poster}
            alt={`${movie.title} poster`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Clapperboard className="h-8 w-8" />
          </div>
        )}

        {signedIn ? (
          <button
            onClick={onSave}
            aria-pressed={saved}
            aria-label={
              saved ? `Remove ${movie.title} from watchlist` : `Save ${movie.title} to watchlist`
            }
            className={cn(
              "absolute bottom-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-md bg-background/90",
              saved ? "text-primary" : "text-foreground",
            )}
          >
            {saved ? <BookmarkCheck className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
          </button>
        ) : (
          <Link
            to="/auth"
            aria-label="Sign in to save films"
            className="absolute bottom-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-md bg-background/90 text-foreground"
          >
            <Bookmark className="h-5 w-5" />
          </Link>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-4">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-primary">
          {movie.matchScore}% match
          {movie.runtime
            ? ` · ${
                movie.mediaType === "tv"
                  ? `${movie.runtime}m / ep`
                  : `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m`
              }`
            : ""}
          {movie.mediaType === "tv" ? " · Series" : ""}
        </p>
        <h3 className="mt-1 font-display text-2xl leading-snug">
          {movie.title} <span className="text-base text-muted-foreground">{movie.year}</span>
        </h3>

        <div className="mt-3 h-1 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${movie.matchScore}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 text-primary" />
            TMDB {movie.tmdbScore}
          </span>
          {movie.imdb && <span>IMDb {movie.imdb}</span>}
          {movie.rottenTomatoes && <span>RT {movie.rottenTomatoes}</span>}
        </div>

        {movie.reasons.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
            {movie.reasons.slice(0, 3).map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}

        <p className={cn("mt-3 text-sm text-muted-foreground", !open && "line-clamp-3")}>
          {movie.overview}
        </p>
        {movie.overview.length > 160 && (
          <button
            onClick={() => setOpen((o) => !o)}
            className="mt-1 min-h-11 self-start text-sm font-medium text-primary hover:underline"
          >
            {open ? "Show less" : "Read more"}
          </button>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {movie.genres.slice(0, 3).map((g) => (
            <span key={g} className="text-xs text-muted-foreground">
              {g}
            </span>
          ))}
        </div>

        <div className="mt-4">
          {signedIn ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">
                  {myRating ? "You rated it" : "Seen it? Rate it"}
                </span>
                <StarRating value={myRating} onChange={onRate} size="sm" />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {myRating
                  ? `${ratingLabel(myRating)} — shaping your next picks`
                  : "Your stars teach Reelmax what to serve next"}
              </p>
            </>
          ) : (
            <Link to="/auth" className="text-sm text-muted-foreground hover:text-primary">
              Sign in to rate this film
            </Link>
          )}
        </div>

        {movie.imdbId && (
          <a
            href={`https://www.imdb.com/title/${movie.imdbId}/`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline"
          >
            View on IMDb
          </a>
        )}
      </div>
    </article>
  );
}
