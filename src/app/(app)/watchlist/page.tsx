"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Star,
  Trash2,
} from "lucide-react";
import { useCollection } from "@/components/providers/CollectionProvider";
import { ConfirmRemoveModal } from "@/components/movie/ConfirmRemoveModal";
import { entryToTmdbMovie } from "@/components/movie/MovieCard";
import { MovieEntryModal } from "@/components/movie/MovieEntryModal";
import { EmptyState, MovieGridSkeleton } from "@/components/movie/MovieGrid";
import { MoviePoster } from "@/components/movie/MoviePoster";
import { StatusBadge } from "@/components/movie/StatusBadge";
import { formatRuntime, getLanguageLabel, getReleaseYear } from "@/lib/constants";
import type { MovieEntry, TmdbMovie } from "@/types/movie";

export default function WatchlistPage() {
  const { entries, isLoading, removeMovie, showToast } = useCollection();

  const [modalMovie, setModalMovie] = useState<TmdbMovie | null>(null);
  const [modalEntry, setModalEntry] = useState<MovieEntry | undefined>(undefined);
  const [removeTarget, setRemoveTarget] = useState<MovieEntry | null>(null);
  const [removing, setRemoving] = useState(false);

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await removeMovie(removeTarget._id, removeTarget.title);
      setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  const watchlistItems = useMemo(
    () => entries.filter((e) => e.status === "watchlist"),
    [entries]
  );

  const handleMarkWatchedAndRate = (entry: MovieEntry) => {
    const tmdb = entryToTmdbMovie(entry);
    setModalMovie(tmdb);
    setModalEntry({
      ...entry,
      status: "watched",
      watchedAt: entry.watchedAt || new Date().toISOString().slice(0, 10),
    });
  };

  if (isLoading) {
    return (
      <div className="pt-8">
        <MovieGridSkeleton count={6} />
      </div>
    );
  }

  return (
    <>
      <div className="animate-fade-up w-full space-y-7 pt-5 sm:space-y-8 sm:pt-8">
        <div>
          <span className="font-display inline-block -rotate-2 rounded-md border-[3px] border-[#0a0f24] bg-[#2d9bff] px-3 py-0.5 text-sm tracking-[0.06em] text-[#0a0f24] shadow-[3px_3px_0_#0a0f24]">
            Up next
          </span>
          <h1 className="font-display mt-2.5 text-4xl tracking-[0.04em] text-[var(--text-primary)] sm:text-5xl">
            Watchlist &amp; Up Next
          </h1>
          <p className="mt-1 text-sm font-bold text-[var(--text-muted)]">
            Movies queued for future viewing. Mark a movie as Watched to log your
            personal rating.
          </p>
        </div>

        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#0a0f24] bg-[#2d9bff] text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]">
              <Bookmark className="h-4 w-4" />
            </span>
            <h2 className="font-display text-2xl tracking-[0.04em] text-[var(--text-primary)] sm:text-3xl">
              Watchlist Queue ({watchlistItems.length})
            </h2>
          </div>

          {watchlistItems.length === 0 ? (
            <EmptyState
              title="Your watchlist is clear"
              description="Browse the movie catalog on Home or click Add Movie to save movies you plan to watch next."
              actionLabel="Browse Movies"
              actionHref="/#movie-catalog"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {watchlistItems.map((entry) => (
                <WatchQueueCard
                  key={entry._id}
                  entry={entry}
                  onMarkWatched={() => handleMarkWatchedAndRate(entry)}
                  onRemove={() => setRemoveTarget(entry)}
                  onCopied={() => showToast(`Copied "${entry.title}"`)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <MovieEntryModal
        open={Boolean(modalMovie)}
        onClose={() => setModalMovie(null)}
        movie={modalMovie}
        existingEntry={modalEntry}
      />

      <ConfirmRemoveModal
        open={Boolean(removeTarget)}
        movieTitle={removeTarget?.title ?? ""}
        isRemoving={removing}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
      />
    </>
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand when clipboard API is blocked (e.g. HTTP on mobile LAN)
  }

  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

function WatchQueueCard({
  entry,
  onMarkWatched,
  onRemove,
  onCopied,
}: {
  entry: MovieEntry;
  onMarkWatched: () => void;
  onRemove: () => void;
  onCopied: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyTitle = async () => {
    const ok = await copyToClipboard(entry.title);
    if (!ok) return;
    setCopied(true);
    onCopied();
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="shonen-panel flex gap-3.5 rounded-[18px] p-3.5 sm:gap-4 sm:p-4">
      <Link
        href={`/movies/${entry.tmdbId}`}
        className="shonen-card w-20 shrink-0 overflow-hidden rounded-[12px] bg-[#0d1b3d] transition-transform duration-150 hover:-translate-y-0.5 sm:w-28"
      >
        <MoviePoster posterPath={entry.posterPath} title={entry.title} size="w342" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <StatusBadge status={entry.status} />
            <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#0a0f24] bg-[#ffe14a] px-2 py-0.5 text-[11px] font-black text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]">
              <Star className="h-3 w-3 fill-[#ff7a1a] text-[#0a0f24]" />
              <span>
                {entry.tmdbVoteAverage && entry.tmdbVoteAverage > 0
                  ? `${entry.tmdbVoteAverage.toFixed(1)} / 10`
                  : "Unrated"}
              </span>
              <span className="text-[9px] uppercase tracking-wide text-[#5a4a2a]">
                TMDB
              </span>
            </span>
            {entry.imdbId && (
              <a
                href={`https://www.imdb.com/title/${entry.imdbId}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 rounded-lg border-2 border-[#0a0f24] bg-[#f5c518] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#0a0f24] shadow-[2px_2px_0_#0a0f24] transition hover:brightness-95"
              >
                <span>IMDb</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            )}
            <span className="text-[11px] font-extrabold text-[#5a4a2a] sm:text-xs">
              {getReleaseYear(entry.releaseDate)} ·{" "}
              {getLanguageLabel(entry.originalLanguage)}
              {entry.runtime ? ` · ${formatRuntime(entry.runtime)}` : ""}
            </span>
          </div>

          <div className="mt-2 flex items-start justify-between gap-2">
            <h3 className="min-w-0 select-text break-words text-base font-black text-[#0a0f24] sm:text-lg">
              {entry.title}
            </h3>
            <button
              type="button"
              onClick={handleCopyTitle}
              aria-label={`Copy ${entry.title}`}
              title={copied ? "Copied!" : "Copy title"}
              className={`shonen-btn-sm inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-black text-[#0a0f24] ${
                copied ? "bg-[#ffe14a]" : "bg-white"
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {entry.review ? (
            <p className="mt-1 line-clamp-2 text-xs font-bold text-[#3b2e16]">
              &ldquo;{entry.review}&rdquo;
            </p>
          ) : (
            <p className="mt-1 line-clamp-2 text-xs font-bold text-[#5a4a2a]">
              {entry.overview}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onMarkWatched}
            className="shonen-btn-sm inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#ff7a1a] px-3 text-xs font-black text-[#0a0f24] sm:flex-none sm:px-4"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Mark Watched &amp; Rate</span>
          </button>

          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${entry.title} from watchlist`}
            className="shonen-btn-sm inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#e8392b] text-white sm:ml-auto"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
