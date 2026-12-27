import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Check, Clapperboard, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { EmptyState, ErrorState, PosterSkeletons } from "@/components/EmptyState";
import { cn } from "@/lib/utils";
import { StarRating, ratingLabel } from "@/components/StarRating";
import { clearRating, fetchRatings, rateMovie } from "@/lib/ratings";
import { useAuth } from "@/hooks/useAuth";
import { posterSrc, posterSrcSet } from "@/lib/poster";
import { fetchWatchlist, removeFromWatchlist, toggleWatched } from "@/lib/watchlist";

export const Route = createFileRoute("/_authenticated/watchlist")({
  head: () => ({
    meta: [
      { title: "Your watchlist — Reelmax" },
      {
        name: "description",
        content: "Every film you saved on Reelmax, with IMDb and Rotten Tomatoes scores.",
      },
      { property: "og:title", content: "Your watchlist — Reelmax" },
      { property: "og:description", content: "Films you saved, ready for your next free evening." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WatchlistPage,
});

function WatchlistPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["watchlist"],
    queryFn: fetchWatchlist,
  });
  const ratingsQuery = useQuery({ queryKey: ["ratings"], queryFn: fetchRatings, enabled: !!user });
  const myRatings = new Map((ratingsQuery.data ?? []).map((r) => [r.movie_id, r.rating]));

  const rate = useMutation({
    mutationFn: async (v: {
      row: {
        movie_id: number;
        title: string;
        poster: string | null;
        year: string | null;
        genres: string[];
      };
      rating: number | null;
    }) => {
      if (!user) throw new Error("not signed in");
      if (v.rating === null) {
        await clearRating(v.row.movie_id);
      } else {
        await rateMovie({
          userId: user.id,
          movie: {
            id: v.row.movie_id,
            title: v.row.title,
            poster: v.row.poster,
            year: v.row.year ?? "",
            genres: v.row.genres,
          },
          rating: v.rating,
        });
      }
      return v.rating;
    },
    onSuccess: (rating) => {
      toast.success(
        rating === null ? "Rating cleared" : `Noted — ${ratingLabel(rating)?.toLowerCase()}`,
      );
      queryClient.invalidateQueries({ queryKey: ["ratings"] });
    },
    onError: () => toast.error("Couldn't save that rating"),
  });

  const remove = useMutation({
    mutationFn: (movieId: number) => removeFromWatchlist(movieId),
    onSuccess: () => {
      toast.success("Removed from your watchlist");
      queryClient.invalidateQueries({ queryKey: ["watchlist"] });
    },
  });

  const watched = useMutation({
    mutationFn: (v: { movieId: number; watched: boolean }) => toggleWatched(v.movieId, v.watched),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["watchlist"] }),
  });

  return (
    <>
      <SiteHeader />
      <main className="page-shell">
        <h1 className="text-[2.75rem] leading-none md:text-[4.25rem]">Watchlist</h1>

        {isLoading && (
          <div className="mt-10">
            <PosterSkeletons count={3} />
          </div>
        )}

        {isError && (
          <ErrorState
            title="Couldn't load your watchlist"
            body="Check your connection and try again."
            action={
              <Button variant="outline" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        )}

        {!isLoading && !isError && (data?.length ?? 0) === 0 && (
          <EmptyState
            icon={Bookmark}
            title="Nothing saved yet"
            body="Get a shortlist and tap the bookmark on any film."
            action={
              <Button asChild>
                <Link to="/">Find films</Link>
              </Button>
            }
          />
        )}

        <div className="mt-8">
          {data?.map((row) => (
            <article
              key={row.id}
              className="grid grid-cols-[7.25rem_1fr] gap-4 border-t border-border py-4 sm:grid-cols-[9.5rem_1fr]"
            >
              <div className="poster-frame relative aspect-[2/3]">
                {row.poster ? (
                  <img
                    src={posterSrc(row.poster, 342) ?? row.poster}
                    srcSet={posterSrcSet(row.poster)}
                    sizes="(max-width: 640px) 7.25rem, 9.5rem"
                    alt={`${row.title} poster`}
                    width={342}
                    height={513}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Clapperboard className="h-6 w-6" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <h2
                  className={cn(
                    "font-display text-[1.85rem] leading-[0.95] sm:text-[2.35rem]",
                    row.watched && "line-through opacity-70",
                  )}
                >
                  {row.title}
                </h2>
                <p className="figure mt-2 text-sm">
                  {[
                    row.year,
                    row.match_score != null ? `${row.match_score}% match` : null,
                    row.imdb ? `IMDb ${row.imdb}` : null,
                    row.rotten_tomatoes ? `RT ${row.rotten_tomatoes}` : null,
                  ]
                    .filter(Boolean)
                    .join("   ")}
                </p>
                <div className="mt-2">
                  <StarRating
                    size="sm"
                    value={myRatings.get(row.movie_id) ?? null}
                    onChange={(rating) =>
                      rate.mutate({
                        row: {
                          movie_id: row.movie_id,
                          title: row.title,
                          poster: row.poster,
                          year: row.year,
                          genres: row.genres,
                        },
                        rating,
                      })
                    }
                  />
                </div>
                <p className="text-base">{ratingLabel(myRatings.get(row.movie_id) ?? null)}</p>
                <div className="mt-2 flex gap-2">
                  <Button
                    size="sm"
                    variant={row.watched ? "default" : "outline"}
                    onClick={() => watched.mutate({ movieId: row.movie_id, watched: !row.watched })}
                  >
                    <Check className="h-4 w-4" /> {row.watched ? "Watched" : "Mark watched"}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove ${row.title}`}
                    onClick={() => remove.mutate(row.movie_id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
