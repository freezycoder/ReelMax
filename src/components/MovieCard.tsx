import { useState } from "react";
import * as m from "motion/react-m";
import { FilmActions } from "@/components/FilmActions";
import { ScoreLine } from "@/components/FilmMeta";
import { PosterImage } from "@/components/PosterImage";
import { cn } from "@/lib/utils";
import type { Recommendation } from "@/lib/moods";

export function MovieCard({
  movie,
  featured = false,
  revealIndex,
  layoutKey,
  signedIn,
  saved,
  onSave,
  myRating,
  onRate,
}: {
  movie: Recommendation;
  featured?: boolean;
  revealIndex?: number;
  layoutKey: string;
  signedIn: boolean;
  saved: boolean;
  onSave: () => void;
  myRating: number | null;
  onRate: (rating: number | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const playReveal = revealIndex != null;
  const delay = playReveal ? Math.min(revealIndex, 8) * 0.045 : 0;

  return (
    <m.article
      layout
      layoutDependency={layoutKey}
      initial={playReveal ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.32,
        delay,
        ease: "easeOut",
        layout: { duration: 0.28, ease: "easeOut" },
      }}
      className={cn(
        "border-t border-border",
        featured
          ? "grid grid-cols-[10rem_1fr] gap-4 py-5 md:grid-cols-[minmax(13rem,18rem)_1fr] md:items-start md:gap-10 md:py-6"
          : "grid grid-cols-[7.25rem_1fr] gap-4 py-4 sm:grid-cols-[9.5rem_1fr] sm:gap-6",
      )}
    >
      <PosterImage
        src={movie.poster}
        title={movie.title}
        filmId={movie.id}
        priority={featured}
        sizes={featured ? "(max-width: 768px) 10rem, 18rem" : "(max-width: 640px) 7.25rem, 9.5rem"}
        {...(featured ? { className: "w-full md:max-w-[18rem]" } : {})}
      />

      <div className="min-w-0">
        <h3
          className={cn(
            "font-display leading-[0.95]",
            featured
              ? "text-[1.85rem] sm:text-[2.35rem] md:text-[3.15rem]"
              : "text-[1.55rem] sm:text-[2rem]",
          )}
        >
          {movie.title}
        </h3>

        <ScoreLine movie={movie} />

        {movie.genres.length > 0 && (
          <p className="mt-2 text-base text-foreground">{movie.genres.slice(0, 3).join(", ")}</p>
        )}

        <p
          className={cn(
            "mt-3 max-w-2xl text-base",
            !open && (featured ? "line-clamp-3" : "line-clamp-2"),
          )}
        >
          {movie.overview}
        </p>
        {movie.overview.length > 140 && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="mt-1 min-h-11 text-base underline-offset-4 hover:underline"
          >
            {open ? "Less" : "More"}
          </button>
        )}

        <FilmActions
          movie={movie}
          signedIn={signedIn}
          saved={saved}
          onSave={onSave}
          myRating={myRating}
          onRate={onRate}
        />
      </div>
    </m.article>
  );
}
