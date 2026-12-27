import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Check, Clapperboard, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteHeader } from "@/components/SiteHeader";
import { cn } from "@/lib/utils";
import { StarRating, ratingLabel } from "@/components/StarRating";
import { clearRating, fetchRatings, rateMovie } from "@/lib/ratings";
import { useAuth } from "@/hooks/useAuth";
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
  const { data, isLoading } = useQuery({ queryKey: ["watchlist"], queryFn: fetchWatchlist });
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
      <main className="mx-auto w-full max-w-6xl px-5 pb-24 pt-12">
        <h1 className="text-5xl md:text-6xl">
          Your <span className="text-gold">watchlist</span>
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Films you saved, kept to your account across devices.
        </p>

        {isLoading && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72 w-full rounded-2xl" />
            ))}
          </div>
        )}

        {!isLoading && (data?.length ?? 0) === 0 && (
          <div className="bento-tile grain mt-10 flex flex-col items-center gap-3 px-6 py-16 text-center">
            <Bookmark className="h-8 w-8 text-primary" />
            <p className="max-w-sm text-sm text-muted-foreground">
              Nothing saved yet. Get a shortlist and tap the bookmark on any film.
            </p>
            <Button asChild className="mt-2">
              <Link to="/">Find a film</Link>
            </Button>
          </div>
        )}

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data?.map((row) => (
            <article key={row.id} className="bento-tile sheen flex overflow-hidden">
              <div className="relative w-28 shrink-0 bg-secondary">
                {row.poster ? (
                  <img
                    src={row.poster}
                    alt={`${row.title} poster`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <Clapperboard className="h-6 w-6" />
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h2
                  className={cn("text-xl leading-snug", row.watched && "line-through opacity-70")}
                >
                  {row.title} <span className="text-sm text-muted-foreground">{row.year}</span>
                </h2>
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  {row.match_score != null && (
                    <Badge variant="secondary">{row.match_score}% match</Badge>
                  )}
                  {row.imdb && <Badge variant="secondary">IMDb {row.imdb}</Badge>}
                  {row.rotten_tomatoes && (
                    <Badge variant="secondary">🍅 {row.rotten_tomatoes}</Badge>
                  )}
                </div>
                <div className="mt-3 flex items-center gap-2">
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
                  <span className="text-xs text-muted-foreground">
                    {ratingLabel(myRatings.get(row.movie_id) ?? null) ?? "Rate it"}
                  </span>
                </div>
                <div className="mt-auto flex gap-2 pt-4">
                  <Button
                    size="sm"
                    variant={row.watched ? "default" : "outline"}
                    onClick={() => watched.mutate({ movieId: row.movie_id, watched: !row.watched })}
                  >
                    <Check className="mr-1 h-3.5 w-3.5" />{" "}
                    {row.watched ? "Watched" : "Mark watched"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove.mutate(row.movie_id)}>
                    <Trash2 className="h-3.5 w-3.5" />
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
