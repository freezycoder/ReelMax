import { Link } from "@tanstack/react-router";
import { Clapperboard } from "lucide-react";
import * as m from "motion/react-m";

import { posterSrc, posterSrcSet } from "@/lib/poster";
import { cn } from "@/lib/utils";

export function PosterImage({
  src,
  title,
  filmId,
  sizes,
  priority = false,
  link = true,
  className,
}: {
  src: string | null;
  title: string;
  filmId: number;
  sizes: string;
  priority?: boolean;
  link?: boolean;
  className?: string;
}) {
  const resolved = posterSrc(src, 500);
  const srcSet = posterSrcSet(src);

  const frame = (
    <m.div
      layoutId={`poster-${filmId}`}
      className="h-full w-full"
      {...(link ? { whileHover: { scale: 1.03 }, whileTap: { scale: 0.99 } } : {})}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      {resolved ? (
        <img
          src={resolved}
          srcSet={srcSet}
          sizes={sizes}
          alt={`${title} poster`}
          width={500}
          height={750}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full items-center justify-center text-foreground">
          <Clapperboard className="h-6 w-6" />
        </div>
      )}
    </m.div>
  );

  if (!link) {
    return (
      <div className={cn("poster-frame relative block aspect-[2/3] overflow-hidden", className)}>
        {frame}
      </div>
    );
  }

  return (
    <Link
      to="/film/$id"
      params={{ id: String(filmId) }}
      className={cn("poster-frame relative block aspect-[2/3] overflow-hidden", className)}
      aria-label={`${title} details`}
    >
      {frame}
    </Link>
  );
}
