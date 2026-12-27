import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bookmark, BookmarkCheck, Clapperboard, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
      className="bento-tile sheen rise-in group flex flex-col hover:-translate-y-1.5"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-secondary">
        {movie.poster ? (
          <img
            src={movie.poster}
            alt={`${movie.title} poster`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Clapperboard className="h-8 w-8" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/25 to-transparent opacity-80" />

        <span className="absolute left-3 top-3 rounded-full bg-background/85 px-2.5 py-1 text-xs font-semibold text-primary backdrop-blur">
          {movie.matchScore}% match
        </span>
        {movie.runtime && (
          <span className="absolute right-3 top-3 rounded-full bg-background/85 px-2.5 py-1 text-xs font-medium backdrop-blur">
            {movie.mediaType === "tv"
              ? `${movie.runtime}m / ep`
              : `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m`}
          </span>
        )}
        {movie.mediaType === "tv" && (
          <span className="absolute left-3 top-11 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
            Series
            {movie.seasons ? ` · ${movie.seasons} season${movie.seasons === 1 ? "" : "s"}` : ""}
          </span>
        )}

        {signedIn ? (
          <button
            onClick={onSave}
            aria-pressed={saved}
            aria-label={
              saved ? `Remove ${movie.title} from watchlist` : `Save ${movie.title} to watchlist`
            }
            className={cn(
              "absolute bottom-3 right-3 z-10 rounded-full border border-border bg-background/85 p-2.5 backdrop-blur transition-all hover:scale-110",
              saved ? "border-primary text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        ) : (
          <Link
            to="/auth"
            aria-label="Sign in to save films"
            className="absolute bottom-3 right-3 z-10 rounded-full border border-border bg-background/85 p-2.5 text-muted-foreground backdrop-blur transition-all hover:scale-110 hover:text-foreground"
          >
            <Bookmark className="h-4 w-4" />
          </Link>
        )}

        {movie.reasons.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-3 p-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <ul className="space-y-1 text-xs text-foreground/90">
              {movie.reasons.slice(0, 3).map((r) => (
                <li key={r} className="flex gap-1.5">
                  <span className="text-primary">•</span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-2xl leading-snug">
          {movie.title} <span className="text-base text-muted-foreground">{movie.year}</span>
        </h3>

        <div className="mt-3 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full transition-[width] duration-700"
              style={{ width: `${movie.matchScore}%`, background: "var(--gradient-gold)" }}
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="secondary" className="gap-1">
            <Star className="h-3 w-3 text-primary" />
            TMDB {movie.tmdbScore}
          </Badge>
          {movie.imdb && <Badge variant="secondary">IMDb {movie.imdb}</Badge>}
          {movie.rottenTomatoes && <Badge variant="secondary">🍅 {movie.rottenTomatoes}</Badge>}
        </div>

        <p className={cn("mt-3 text-sm text-muted-foreground", !open && "line-clamp-3")}>
          {movie.overview}
        </p>
        {movie.overview.length > 160 && (
          <button
            onClick={() => setOpen((o) => !o)}
            className="mt-1 self-start text-xs font-medium text-primary hover:underline"
          >
            {open ? "Show less" : "Read more"}
          </button>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {movie.genres.slice(0, 3).map((g) => (
            <span
              key={g}
              className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground"
            >
              {g}
            </span>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-border bg-secondary/40 p-3">
          {signedIn ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {myRating ? "You rated it" : "Seen it? Rate it"}
                </span>
                <StarRating value={myRating} onChange={onRate} size="sm" />
              </div>
              <p className="mt-1 text-xs text-primary">
                {myRating
                  ? `${ratingLabel(myRating)} — shaping your next picks`
                  : "Your stars teach Reelmax what to serve next"}
              </p>
            </>
          ) : (
            <Link to="/auth" className="text-xs text-muted-foreground hover:text-primary">
              Sign in to rate this film and train your recommendations →
            </Link>
          )}
        </div>

        {movie.imdbId && (
          <a
            href={`https://www.imdb.com/title/${movie.imdbId}/`}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary transition-transform hover:translate-x-1"
          >
            View on IMDb →
          </a>
        )}
      </div>
    </article>
  );
}
