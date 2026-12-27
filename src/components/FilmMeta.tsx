import type { Recommendation } from "@/lib/moods";

function runtimeLabel(movie: Recommendation) {
  if (!movie.runtime) return null;
  if (movie.mediaType === "tv") return `${movie.runtime}m/ep`;
  return `${movie.runtime}m`;
}

export function MatchMeter({ score }: { score: number }) {
  return (
    <div className="min-w-[7.5rem]">
      <p className="figure text-sm">{score}% match</p>
      <div className="mt-1 h-1 w-24 bg-secondary" aria-hidden="true">
        <div
          className="h-full bg-accent"
          style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        />
      </div>
    </div>
  );
}

export function ScoreLine({ movie }: { movie: Recommendation }) {
  const runtime = runtimeLabel(movie);
  const scores = [
    movie.tmdbScore != null ? { label: "TMDB", value: String(movie.tmdbScore) } : null,
    movie.imdb ? { label: "IMDb", value: movie.imdb } : null,
    movie.rottenTomatoes ? { label: "RT", value: movie.rottenTomatoes } : null,
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-2">
      {movie.year ? <span className="figure text-sm">{movie.year}</span> : null}
      {runtime ? <span className="figure text-sm">{runtime}</span> : null}
      {movie.matchScore != null ? <MatchMeter score={movie.matchScore} /> : null}
      {scores.map((score) => (
        <span key={score.label} className="figure text-sm">
          <span className="text-foreground">{score.label}</span> {score.value}
        </span>
      ))}
    </div>
  );
}
