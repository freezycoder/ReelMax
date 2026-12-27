import { LayoutGroup } from "motion/react";

import { MovieCard } from "@/components/MovieCard";
import type { Recommendation } from "@/lib/moods";

export function ProgrammeList({
  results,
  signedIn,
  savedIds,
  ratings,
  onSave,
  onRate,
  reveal,
}: {
  results: Recommendation[];
  signedIn: boolean;
  savedIds: Set<number>;
  ratings: Map<number, number | null | undefined>;
  onSave: (movie: Recommendation) => void;
  onRate: (movie: Recommendation, rating: number | null) => void;
  reveal: boolean;
}) {
  const [feature, ...rest] = results;
  if (!feature) return null;
  const layoutKey = results.map((movie) => movie.id).join(",");

  return (
    <LayoutGroup>
      <div>
        <MovieCard
          movie={feature}
          featured
          layoutKey={layoutKey}
          {...(reveal ? { revealIndex: 0 } : {})}
          signedIn={signedIn}
          saved={savedIds.has(feature.id)}
          onSave={() => onSave(feature)}
          myRating={ratings.get(feature.id) ?? null}
          onRate={(rating) => onRate(feature, rating)}
        />
        {rest.map((movie, index) => (
          <MovieCard
            key={movie.id}
            movie={movie}
            layoutKey={layoutKey}
            {...(reveal ? { revealIndex: index + 1 } : {})}
            signedIn={signedIn}
            saved={savedIds.has(movie.id)}
            onSave={() => onSave(movie)}
            myRating={ratings.get(movie.id) ?? null}
            onRate={(rating) => onRate(movie, rating)}
          />
        ))}
      </div>
    </LayoutGroup>
  );
}
