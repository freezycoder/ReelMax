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
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="grid grid-cols-[5.5rem_1fr] gap-4 border-t border-border py-5">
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
