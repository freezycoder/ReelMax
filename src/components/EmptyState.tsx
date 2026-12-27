import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  title,
  body,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 border-t border-border py-8">
      <h2 className="font-display text-3xl">{title}</h2>
      {body ? <p className="max-w-md text-base">{body}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 border-t border-border py-8" role="alert">
      <h2 className="font-display text-3xl text-destructive">{title}</h2>
      <p className="max-w-md text-base">{body}</p>
      {action}
    </div>
  );
}

export function PosterSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div>
      <div className="grid grid-cols-[10rem_1fr] gap-4 border-t border-border py-5 md:grid-cols-[minmax(13rem,18rem)_1fr] md:gap-10 md:py-6">
        <div className="aspect-[2/3] w-full animate-pulse bg-secondary md:max-w-[18rem]" />
        <div className="space-y-3 pt-1">
          <div className="h-12 w-3/4 animate-pulse bg-secondary" />
          <div className="h-4 w-1/2 animate-pulse bg-secondary" />
          <div className="h-4 w-2/3 animate-pulse bg-secondary" />
        </div>
      </div>
      {Array.from({ length: Math.max(0, count - 1) }).map((_, i) => (
        <div
          key={i}
          className="grid grid-cols-[7.25rem_1fr] gap-4 border-t border-border py-4 sm:grid-cols-[9.5rem_1fr]"
        >
          <div className="aspect-[2/3] animate-pulse bg-secondary" />
          <div className="space-y-3 pt-1">
            <div className="h-8 w-2/3 animate-pulse bg-secondary" />
            <div className="h-4 w-1/2 animate-pulse bg-secondary" />
          </div>
        </div>
      ))}
    </div>
  );
}
