import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EyeOff, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/StarRating";
import { ErrorState } from "@/components/EmptyState";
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
          <h2 className="text-lg">Series you've seen</h2>
        </div>
        <Button variant="outline" onClick={() => setPage((p) => p + 1)} disabled={deck.isFetching}>
          <RefreshCw className="h-4 w-4" />
          More series
        </Button>
      </div>

      {deck.data?.error && (
        <div className="mt-4">
          <ErrorState title="Couldn't load series" body={deck.data.error} />
        </div>
      )}

      <div className="mt-5 flex snap-x gap-4 overflow-x-auto pb-3">
        {deck.isLoading &&
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="w-56 shrink-0">
              <div className="aspect-[2/3] animate-pulse bg-secondary" />
            </div>
          ))}
        {cards.map((c) => (
          <div key={c.id} className="w-56 shrink-0 snap-start">
            {c.poster ? (
              <img
                src={c.poster}
                alt={c.title}
                loading="lazy"
                className="poster-frame aspect-[2/3] w-full object-cover"
              />
            ) : (
              <div className="poster-frame aspect-[2/3] w-full bg-secondary" />
            )}
            <p className="mt-2 line-clamp-1 text-sm font-semibold" title={c.title}>
              {c.title}
            </p>
            <p className="figure text-sm">{c.year}</p>
            <StarRating
              size="sm"
              className="mt-1"
              value={null}
              disabled={rate.isPending}
              onChange={(r) => r && rate.mutate({ card: c, rating: r })}
            />
            <button
              onClick={() => setHidden((h) => new Set(h).add(c.id))}
              className="mt-1 flex min-h-11 items-center gap-1 text-sm text-foreground hover:underline"
            >
              <EyeOff className="h-3 w-3" /> Haven't seen
            </button>
          </div>
        ))}
        {!deck.isLoading && cards.length === 0 && !deck.data?.error && (
          <p className="text-base">All rated. More series loads another batch.</p>
        )}
      </div>
    </div>
  );
}
