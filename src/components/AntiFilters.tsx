import { useEffect, useState } from "react";
import { Ban } from "lucide-react";

import { cn } from "@/lib/utils";
import { ANTI_FILTERS } from "@/lib/moods";

const KEY = "moodreel:anti-filters";

/** Persists the user's "never recommend this" choices locally. */
export function useAntiFilters() {
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setTags(JSON.parse(raw));
    } catch {
      /* ignore malformed storage */
    }
  }, []);

  const toggle = (id: string) =>
    setTags((prev) => {
      const next = prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id];
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

  return { tags, toggle };
}

export function AntiFilterPicker({
  tags,
  onToggle,
  className,
}: {
  tags: string[];
  onToggle: (id: string) => void;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex items-baseline gap-3">
        <Ban className="h-4 w-4 shrink-0 translate-y-0.5 text-primary" />
        <h2 className="text-2xl md:text-3xl">Never recommend me…</h2>
        <span className="hidden text-xs text-muted-foreground sm:inline">
          Optional — these are always filtered out
        </span>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {ANTI_FILTERS.map((f) => {
          const on = tags.includes(f.id);
          return (
            <button
              key={f.id}
              onClick={() => onToggle(f.id)}
              aria-pressed={on}
              title={f.hint}
              className={cn(
                "rounded-full border border-border px-4 py-1.5 text-sm text-muted-foreground transition-all duration-200",
                "hover:-translate-y-0.5 hover:border-destructive/60 hover:text-foreground active:scale-95",
                on &&
                  "border-destructive bg-destructive/15 font-semibold text-destructive line-through",
              )}
            >
              {f.label}
            </button>
          );
        })}
      </div>
      {tags.length > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          Saved on this device · {tags.length} filter{tags.length > 1 ? "s" : ""} active
        </p>
      )}
    </div>
  );
}
