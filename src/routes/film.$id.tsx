import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import * as m from "motion/react-m";
import { toast } from "sonner";

import { FilmActions } from "@/components/FilmActions";
import { ScoreLine } from "@/components/FilmMeta";
import { PosterImage } from "@/components/PosterImage";
import { SiteHeader } from "@/components/SiteHeader";
import { useAuth } from "@/hooks/useAuth";
import type { Recommendation } from "@/lib/moods";
import { readProgrammeFilm } from "@/lib/programme-cache";
import { clearRating, fetchRatings, rateMovie } from "@/lib/ratings";
import { addToWatchlist, fetchWatchlist, removeFromWatchlist } from "@/lib/watchlist";

export const Route = createFileRoute("/film/$id")({
  component: FilmDetail,
});

function FilmDetail() {
  const { id } = Route.useParams();
  const filmId = Number(id);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [movie, setMovie] = useState<Recommendation | null>(null);

  useEffect(() => {
    setMovie(readProgrammeFilm(filmId));
  }, [filmId]);

  const watchlistQuery = useQuery({
    queryKey: ["watchlist"],
    queryFn: fetchWatchlist,
    enabled: !!user,
  });
  const ratingsQuery = useQuery({
    queryKey: ["ratings"],
    queryFn: fetchRatings,
    enabled: !!user,
  });

  const savedIds = new Set((watchlistQuery.data ?? []).map((row) => row.movie_id));
  const myRating = (ratingsQuery.data ?? []).find((row) => row.movie_id === filmId)?.rating ?? null;

  const saveToggle = useMutation({
    mutationFn: async () => {
      if (!user || !movie) throw new Error("not signed in");
      if (savedIds.has(movie.id)) await removeFromWatchlist(movie.id);
      else await addToWatchlist(user.id, movie);
      return savedIds.has(movie.id);
    },
    onSuccess: (wasSaved) => {
      toast.success(wasSaved ? "Removed from your watchlist" : "Saved to your watchlist");
      queryClient.invalidateQueries({ queryKey: ["watchlist"] });
    },
    onError: () => toast.error("Couldn't update your watchlist"),
  });

  const rate = useMutation({
    mutationFn: async (rating: number | null) => {
      if (!user || !movie) throw new Error("not signed in");
      if (rating === null) await clearRating(movie.id);
      else await rateMovie({ userId: user.id, movie, rating });
      return rating;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ratings"] }),
    onError: () => toast.error("Couldn't save that rating"),
  });

  return (
    <>
      <SiteHeader />
      <main className="page-shell">
        <Link to="/" className="inline-flex min-h-11 items-center text-base hover:underline">
          Programme
        </Link>

        {!movie ? (
          <div className="mt-8 border-t border-border py-8">
            <h1 className="text-[2.35rem] leading-none">Film not in this programme</h1>
            <p className="mt-3 max-w-md text-base">Open it from tonight’s listings.</p>
          </div>
        ) : (
          <m.article
            className="mt-6 grid gap-8 md:grid-cols-[minmax(14rem,20rem)_1fr] md:gap-12"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          >
            <PosterImage
              src={movie.poster}
              title={movie.title}
              filmId={movie.id}
              priority
              link={false}
              sizes="(max-width: 768px) 80vw, 20rem"
              className="w-full max-w-[20rem]"
            />
            <div>
              <h1 className="text-[2.75rem] leading-none md:text-[4rem]">{movie.title}</h1>
              <ScoreLine movie={movie} />
              {movie.genres.length > 0 && (
                <p className="mt-3 text-base">{movie.genres.join(", ")}</p>
              )}
              <p className="mt-5 max-w-2xl text-lg">{movie.overview}</p>
              <FilmActions
                movie={movie}
                signedIn={!!user}
                saved={savedIds.has(movie.id)}
                onSave={() => saveToggle.mutate()}
                myRating={myRating}
                onRate={(rating) => rate.mutate(rating)}
              />
            </div>
          </m.article>
        )}
      </main>
    </>
  );
}
