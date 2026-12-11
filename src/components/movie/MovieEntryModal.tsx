"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Heart, Trash2, X } from "lucide-react";
import { useCollection } from "@/components/providers/CollectionProvider";
import { ConfirmRemoveModal } from "@/components/movie/ConfirmRemoveModal";
import { MoviePoster } from "@/components/movie/MoviePoster";
import { RatingInput } from "@/components/movie/RatingInput";
import { WatchedDateInput } from "@/components/movie/WatchedDateInput";
import { getLanguageLabel, getReleaseYear, STATUS_CONFIG } from "@/lib/constants";
import type { MovieEntry, TmdbMovie, WatchStatus } from "@/types/movie";

interface MovieEntryModalProps {
  open: boolean;
  onClose: () => void;
  movie: TmdbMovie | null;
  existingEntry?: MovieEntry;
}

const STATUS_OPTIONS: WatchStatus[] = ["watchlist", "watched"];

export function MovieEntryModal({
  open,
  onClose,
  movie,
  existingEntry,
}: MovieEntryModalProps) {
  if (!open || !movie || typeof document === "undefined") return null;

  return createPortal(
    <MovieEntryModalInner
      key={`${movie.tmdbId}-${existingEntry?._id ?? "new"}-${existingEntry?.updatedAt ?? "0"}`}
      onClose={onClose}
      movie={movie}
      existingEntry={existingEntry}
    />,
    document.body
  );
}

function MovieEntryModalInner({
  onClose,
  movie,
  existingEntry,
}: {
  onClose: () => void;
  movie: TmdbMovie;
  existingEntry?: MovieEntry;
}) {
  const { addMovie, updateMovie, removeMovie } = useCollection();

  const [status, setStatus] = useState<WatchStatus>(
    existingEntry?.status ?? "watchlist"
  );
  const [personalRating, setPersonalRating] = useState<number | undefined>(
    existingEntry ? existingEntry.personalRating : 8.0
  );
  const [isFavourite, setIsFavourite] = useState(
    existingEntry?.isFavourite ?? false
  );
  const [review, setReview] = useState(existingEntry?.review ?? "");
  const [watchedAt, setWatchedAt] = useState(
    existingEntry?.watchedAt ?? new Date().toISOString().slice(0, 10)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const isWatched = status === "watched";
    try {
      if (existingEntry) {
        await updateMovie(existingEntry._id, {
          status,
          personalRating: isWatched ? (personalRating ?? null) : null,
          isFavourite: isWatched ? isFavourite : false,
          review: isWatched ? review : "",
          watchedAt: isWatched ? watchedAt || null : null,
        });
      } else {
        await addMovie({
          tmdbId: movie.tmdbId,
          status,
          personalRating: isWatched ? personalRating : undefined,
          isFavourite: isWatched ? isFavourite : false,
          review: isWatched ? review : undefined,
          watchedAt: isWatched ? watchedAt || undefined : undefined,
          movieSnapshot: movie,
        });
      }
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existingEntry) return;
    setIsSaving(true);
    try {
      await removeMovie(existingEntry._id, existingEntry.title);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-modal-title"
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-modal pb-safe max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border-[3px] border-[#0a0f24] bg-[var(--bg-surface)] p-4 shadow-[6px_6px_0_#0a0f24] sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--text-muted)]/40 sm:hidden"
        />
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="shonen-card w-14 shrink-0 overflow-hidden rounded-xl">
              <MoviePoster posterPath={movie.posterPath} title={movie.title} size="w185" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-[#ff7a1a] dark:text-[#ffe14a]">
                {existingEntry ? "Edit Diary Entry" : "Add to MovieLook"}
              </p>
              <h2
                id="entry-modal-title"
                className="font-display text-2xl tracking-wide text-[var(--text-primary)]"
              >
                {movie.title}
              </h2>
              <p className="text-xs font-bold text-[var(--text-muted)]">
                {getReleaseYear(movie.releaseDate)} •{" "}
                {getLanguageLabel(movie.originalLanguage)} • TMDB{" "}
                {movie.voteAverage > 0 ? movie.voteAverage.toFixed(1) : "—"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="shonen-btn-sm rounded-xl bg-[#fff8e8] p-2 text-[#0a0f24]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
              Watch Status
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {STATUS_OPTIONS.map((opt) => {
                const active = status === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStatus(opt)}
                    className={`shonen-btn-sm rounded-xl px-3 py-2.5 text-sm font-black ${
                      active
                        ? opt === "watched"
                          ? "bg-[#ffe14a] text-[#0a0f24]"
                          : "bg-[#2d9bff] text-[#0a0f24]"
                        : "bg-[#fff8e8] text-[#5a4a2a]"
                    }`}
                  >
                    {STATUS_CONFIG[opt].label}
                  </button>
                );
              })}
            </div>
          </div>

          {status === "watched" ? (
            <div className="animate-fade-up space-y-4">
              <RatingInput value={personalRating} onChange={setPersonalRating} />

              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setIsFavourite((prev) => !prev)}
                  className={`shonen-btn-sm flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-black ${
                    isFavourite
                      ? "bg-[#e8392b] text-white"
                      : "bg-[#fff8e8] text-[#0a0f24]"
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${isFavourite ? "fill-white text-white" : ""}`}
                  />
                  <span>{isFavourite ? "Marked Favourite" : "Add to Favourites"}</span>
                </button>

                <WatchedDateInput value={watchedAt} onChange={setWatchedAt} />
              </div>

              <div>
                <label
                  htmlFor="personal-review"
                  className="mb-1.5 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]"
                >
                  Personal Notes / Review
                </label>
                <textarea
                  id="personal-review"
                  rows={3}
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Write what stood out, who you watched it with, or why it worked..."
                  className="w-full rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] p-3 text-base font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24] placeholder:text-[#5a4a2a]/70 focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
                />
              </div>
            </div>
          ) : (
            <p className="rounded-xl border-2 border-[#0a0f24] bg-[#fff8e8] px-4 py-3 text-xs font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24]">
              Saved to your Watchlist queue. Click <strong>Watched</strong> anytime to add your rating, favourite, date, and review.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {existingEntry ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setConfirmOpen(true)}
                className="shonen-btn-sm inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#e8392b] px-4 text-sm font-black text-white"
              >
                <Trash2 className="h-4 w-4" />
                <span>Remove</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="shonen-btn-sm h-11 rounded-xl bg-[#fff8e8] px-4 text-sm font-black text-[#0a0f24]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="shonen-btn min-h-[44px] rounded-xl bg-[#ff7a1a] px-5 text-sm font-black text-[#0a0f24] disabled:opacity-60"
              >
                {isSaving
                  ? "Saving..."
                  : existingEntry
                    ? "Save Changes"
                    : "Save to Diary"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {existingEntry && (
        <ConfirmRemoveModal
          open={confirmOpen}
          movieTitle={existingEntry.title}
          isRemoving={isSaving}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
