import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const LABELS = ["Not for me", "Meh", "Good", "Loved it", "All-timer"];

export function StarRating({
  value,
  onChange,
  size = "md",
  className,
  disabled,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  size?: "sm" | "md";
  className?: string;
  disabled?: boolean;
}) {
  const dim = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <div
      className={cn("flex items-center gap-0.5", className)}
      role="group"
      aria-label="Rate this film"
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const active = (value ?? 0) >= n;
        return (
          <button
            key={n}
            type="button"
            disabled={disabled}
            aria-label={`${n} star${n > 1 ? "s" : ""} — ${LABELS[n - 1]}`}
            aria-pressed={active}
            title={LABELS[n - 1]}
            onClick={(e) => {
              e.stopPropagation();
              onChange(value === n ? null : n);
            }}
            className={cn(
              "rounded-full p-0.5 transition-transform hover:scale-125 disabled:opacity-50",
              active ? "text-primary" : "text-muted-foreground/60 hover:text-primary/70",
            )}
          >
            <Star className={cn(dim, active && "fill-current")} />
          </button>
        );
      })}
    </div>
  );
}

export const ratingLabel = (v: number | null) => (v ? LABELS[v - 1] : null);
