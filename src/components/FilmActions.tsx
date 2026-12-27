import { Link } from "@tanstack/react-router";
import { Bookmark } from "lucide-react";
import * as m from "motion/react-m";

import { StarRating, ratingLabel } from "@/components/StarRating";
import type { Recommendation } from "@/lib/moods";
import { cn } from "@/lib/utils";

export function FilmActions({
  movie,
  signedIn,
  saved,
  onSave,
  myRating,
  onRate,
}: {
  movie: Recommendation;
  signedIn: boolean;
  saved: boolean;
  onSave: () => void;
  myRating: number | null;
  onRate: (rating: number | null) => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-2">
      {signedIn ? (
        <button
          type="button"
          onClick={onSave}
          aria-pressed={saved}
          aria-label={
            saved ? `Remove ${movie.title} from watchlist` : `Save ${movie.title} to watchlist`
          }
          className={cn(
            "inline-flex min-h-11 items-center gap-2 px-1 text-base",
            saved ? "text-accent" : "text-foreground",
          )}
        >
          <m.span
            className="inline-flex"
            animate={saved ? { scale: [1, 1.18, 1] } : { scale: 1 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          >
            <Bookmark className={cn("h-5 w-5", saved && "fill-current")} />
          </m.span>
          {saved ? "Saved" : "Save"}
        </button>
      ) : (
        <Link
          to="/auth"
          className="inline-flex min-h-11 items-center gap-2 px-1 text-base hover:underline"
        >
          <Bookmark className="h-5 w-5" />
          Save
        </Link>
      )}

      {signedIn ? (
        <div className="flex flex-wrap items-center">
          <StarRating value={myRating} onChange={onRate} size="sm" />
          {myRating ? <span className="text-base">{ratingLabel(myRating)}</span> : null}
        </div>
      ) : (
        <Link
          to="/auth"
          className="inline-flex min-h-11 items-center px-1 text-base hover:underline"
        >
          Rate
        </Link>
      )}

      {movie.imdbId ? (
        <a
          href={`https://www.imdb.com/title/${movie.imdbId}/`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center px-1 text-base hover:underline"
        >
          IMDb
        </a>
      ) : null}
    </div>
  );
}
