import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EyeOff, Loader2, RefreshCw, Tv } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StarRating } from "@/components/StarRating";
import { rateMovie } from "@/lib/ratings";
import { fetchTasteDeck, type TasteCard } from "@/lib/taste.functions";

export function TasteTailor({
  userId,
  seen,
  likedGenres,
}: {
  userId: string;
  seen: number[];
  likedGenres: number[];
}) {
  const qc = useQueryClient();
  const getDeck = useServerFn(fetchTasteDeck);
  const [page, setPage] = useState(1);
  const [hidden, setHidden] = useState<Set<number>>(new Set());

  const deck = useQuery({
    queryKey: ["taste-deck", page, likedGenres.join(",")],
    queryFn: () => getDeck({ data: { page, exclude: seen, likedGenres } }),
    staleTime: Infinity,
  });

  const rate = useMutation({
    mutationFn: (v: { card: TasteCard; rating: number }) =>
      rateMovie({ userId, movie: v.card, rating: v.rating }),
    onSuccess: (_d, v) => {
      setHidden((h) => new Set(h).add(v.card.id));
      qc.invalidateQueries({ queryKey: ["ratings"] });
    },
    onError: () => toast.error("Couldn't save that rating"),
  });

  const seenSet = new Set(seen);
  const cards = (deck.data?.cards ?? []).filter((c) => !hidden.has(c.id) && !seenSet.has(c.id));

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <Tv className="h-5 w-5 text-primary" />
            <h2 className="text-2xl md:text-3xl">Tailor your taste</h2>
          </div>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Letterboxd doesn't track series, so star the shows you've watched. We lean the picks
            toward genres of films you loved. Haven't seen one? Skip it.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage((p) => p + 1)}
          disabled={deck.isFetching}
        >
          {deck.isFetching ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          More series
        </Button>
      </div>

      {deck.data?.error && <p className="mt-4 text-sm text-destructive">{deck.data.error}</p>}

      <div className="mt-5 flex snap-x gap-4 overflow-x-auto pb-3">
        {deck.isLoading &&
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-40 shrink-0 rounded-xl" />
          ))}
        {cards.map((c) => (
          <div
            key={c.id}
            className="w-40 shrink-0 snap-start rounded-xl border border-border bg-card/60 p-2"
          >
            {c.poster ? (
              <img
                src={c.poster}
                alt={c.title}
                loading="lazy"
                className="aspect-[2/3] w-full rounded-lg object-cover"
              />
            ) : (
              <div className="aspect-[2/3] w-full rounded-lg bg-secondary" />
            )}
            <p className="mt-2 line-clamp-1 text-sm font-semibold" title={c.title}>
              {c.title}
            </p>
            <p className="text-xs text-muted-foreground">{c.year}</p>
            <StarRating
              size="sm"
              className="mt-1"
              value={null}
              disabled={rate.isPending}
              onChange={(r) => r && rate.mutate({ card: c, rating: r })}
            />
            <button
              onClick={() => setHidden((h) => new Set(h).add(c.id))}
              className="mt-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <EyeOff className="h-3 w-3" /> Haven't seen
            </button>
          </div>
        ))}
        {!deck.isLoading && cards.length === 0 && !deck.data?.error && (
          <p className="text-sm text-muted-foreground">
            All rated — tap "More series" for another batch.
          </p>
        )}
      </div>
    </div>
  );
}
