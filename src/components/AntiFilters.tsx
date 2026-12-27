import { useEffect, useState } from "react";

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
      <h2 className="text-lg">Never recommend</h2>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        {ANTI_FILTERS.map((f) => {
          const on = tags.includes(f.id);
          return (
            <button
              key={f.id}
              onClick={() => onToggle(f.id)}
              aria-pressed={on}
              title={f.hint}
              className={cn("chip", on && "chip-active")}
            >
              {f.label}
            </button>
          );
        })}
      </div>
      {tags.length > 0 && (
        <p className="figure mt-3 text-sm">
          {tags.length} filter{tags.length > 1 ? "s" : ""} on
        </p>
      )}
    </div>
  );
}
