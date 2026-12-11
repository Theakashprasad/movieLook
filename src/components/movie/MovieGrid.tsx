import React from "react";
import Link from "next/link";
import { Film } from "lucide-react";

export function MovieGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-7 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
      {children}
    </div>
  );
}

export function MovieGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <MovieGrid>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="shonen-card overflow-hidden rounded-[14px] bg-[var(--bg-surface)]"
        >
          <div className="aspect-[2/3] w-full animate-pulse bg-[var(--bg-elevated)]" />
          <div className="space-y-2 p-3">
            <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--bg-elevated)]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--bg-elevated)]" />
            <div className="h-9 w-full animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
          </div>
        </div>
      ))}
    </MovieGrid>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="shonen-panel flex flex-col items-center justify-center rounded-2xl px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#0a0f24] bg-[#ffe14a] text-[#0a0f24] shadow-[3px_3px_0_#0a0f24]">
        <Film className="h-6 w-6" />
      </div>
      <h3 className="font-display text-2xl tracking-wide text-[#0a0f24]">{title}</h3>
      <p className="mt-1 max-w-md text-sm font-bold text-[#5a4a2a]">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="shonen-btn mt-5 inline-flex min-h-[44px] items-center rounded-[10px] bg-[#ff7a1a] px-5 text-sm font-black text-[#0a0f24]"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionHref && (
        <button
          type="button"
          onClick={onAction}
          className="shonen-btn mt-5 inline-flex min-h-[44px] items-center rounded-[10px] bg-[#ff7a1a] px-5 text-sm font-black text-[#0a0f24]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
