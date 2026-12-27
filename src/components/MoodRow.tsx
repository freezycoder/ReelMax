import { useRef } from "react";
import * as m from "motion/react-m";

import { MOODS } from "@/lib/moods";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { id: null, label: "Any" },
  ...MOODS.map((mood) => ({ id: mood.id, label: mood.label })),
];

export function MoodRow({
  mood,
  onChange,
}: {
  mood: string | null;
  onChange: (mood: string | null) => void;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const move = (from: number, delta: number) => {
    const next = (from + delta + OPTIONS.length) % OPTIONS.length;
    const option = OPTIONS[next]!;
    onChange(option.id);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label="Mood"
      className="-mx-5 flex gap-5 overflow-x-auto border-y border-border px-5 py-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
    >
      {OPTIONS.map((option, index) => {
        const selected = mood === option.id;
        return (
          <button
            key={option.label}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.id)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                event.preventDefault();
                move(index, 1);
              } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                event.preventDefault();
                move(index, -1);
              } else if (event.key === "Home") {
                event.preventDefault();
                onChange(OPTIONS[0]!.id);
                refs.current[0]?.focus();
              } else if (event.key === "End") {
                event.preventDefault();
                const last = OPTIONS.length - 1;
                onChange(OPTIONS[last]!.id);
                refs.current[last]?.focus();
              }
            }}
            className={cn(
              "relative inline-flex min-h-11 shrink-0 items-center px-0.5 text-[1.05rem]",
              selected ? "font-semibold text-foreground" : "text-foreground",
            )}
          >
            {option.label}
            {selected ? (
              <m.span
                layoutId="mood-indicator"
                className="absolute inset-x-0 bottom-1 h-0.5 bg-accent"
                transition={{ duration: 0.22, ease: "easeOut" }}
              />
            ) : (
              <span
                className="absolute inset-x-0 bottom-1 h-0.5 bg-transparent"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
