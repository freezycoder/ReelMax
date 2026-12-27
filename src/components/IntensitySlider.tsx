import { useCallback, useRef } from "react";
import { cn } from "@/lib/utils";

type IntensitySliderProps = {
  /** current value (1..max) */
  value: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  onChange: (value: number) => void;
};

/**
 * Discrete slider for a small fixed range of levels (e.g. mood intensity 1..5).
 *
 * Unlike a continuous slider, every pointer position maps to the *nearest*
 * level, so a tap or a swipe always settles on a real caption — including the
 * middle ones ("Balanced") — never stuck between steps or flung to an extreme.
 * Pointer capture keeps the drag responsive on touch even when the finger
 * leaves the track.
 */
export function IntensitySlider({
  value,
  min = 1,
  max = 5,
  disabled = false,
  className,
  "aria-label": ariaLabel,
  onChange,
}: IntensitySliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const levelFromX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return value;
      const rect = el.getBoundingClientRect();
      const frac = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
      const clamped = Math.max(0, Math.min(1, frac));
      const level = Math.round(min + clamped * (max - min));
      return Math.max(min, Math.min(max, level));
    },
    [max, min, value],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    draggingRef.current = true;
    try {
      trackRef.current?.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const next = levelFromX(e.clientX);
    if (next !== value) onChange(next);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || disabled) return;
    const next = levelFromX(e.clientX);
    if (next !== value) onChange(next);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      trackRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const span = max - min;
  const fillPct = span > 0 ? ((value - min) / span) * 100 : 0;
  const thumbPct = fillPct;

  // tick marks at each level
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  return (
    <div
      ref={trackRef}
      role="slider"
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={(e) => {
        if (disabled) return;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          onChange(Math.min(max, value + 1));
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          onChange(Math.max(min, value - 1));
        } else if (e.key === "Home") {
          e.preventDefault();
          onChange(min);
        } else if (e.key === "End") {
          e.preventDefault();
          onChange(max);
        }
      }}
      className={cn(
        "relative flex h-7 w-full cursor-pointer touch-none select-none items-center",
        className,
        disabled && "cursor-not-allowed opacity-40",
      )}
      style={{ touchAction: "none" }}
    >
      {/* track */}
      <div className="relative h-2.5 w-full grow overflow-hidden rounded-full bg-primary/20">
        {/* fill */}
        <div
          className="absolute left-0 top-0 h-full rounded-full bg-primary"
          style={{ width: `${fillPct}%` }}
        />
      </div>

      {/* tick marks */}
      <div className="pointer-events-none absolute inset-0 flex items-center">
        {ticks.map((t) => {
          const pct = span > 0 ? ((t - min) / span) * 100 : 0;
          const active = t <= value;
          return (
            <span
              key={t}
              className={cn(
                "absolute h-2 w-2 -translate-x-1/2 rounded-full border transition-colors",
                active ? "border-primary bg-primary-foreground" : "border-primary/30 bg-background",
              )}
              style={{ left: `${pct}%` }}
            />
          );
        })}
      </div>

      {/* thumb */}
      <div
        className="pointer-events-none absolute top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-primary/50 bg-background shadow-[var(--shadow-glow)] transition-transform"
        style={{ left: `${thumbPct}%` }}
      >
        <span className="h-2 w-2 rounded-full bg-primary" />
      </div>
    </div>
  );
}
