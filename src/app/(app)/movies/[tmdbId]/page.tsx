"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Globe,
  Heart,
  Pencil,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useCollection } from "@/components/providers/CollectionProvider";
import { ConfirmRemoveModal } from "@/components/movie/ConfirmRemoveModal";
import { MoviePoster } from "@/components/movie/MoviePoster";
import { RatingInput } from "@/components/movie/RatingInput";
import { StatusBadge } from "@/components/movie/StatusBadge";
import { WatchedDateInput } from "@/components/movie/WatchedDateInput";
import { EmptyState } from "@/components/movie/MovieGrid";
import { movieApi } from "@/lib/api-client";
import {
  formatRuntime,
  GENRE_OPTIONS,
  getLanguageLabel,
  getReleaseYear,
  LANGUAGE_OPTIONS,
  STATUS_CONFIG,
} from "@/lib/constants";
import type { MovieEntry, TmdbMovie, WatchStatus } from "@/types/movie";

const STATUS_OPTIONS: WatchStatus[] = ["watchlist", "watched"];

export default function MovieDetailsPage({
  params,
}: {
  params: Promise<{ tmdbId: string }>;
}) {
  const { tmdbId: tmdbIdParam } = use(params);
  const tmdbId = Number(tmdbIdParam);
  const isValidId = Number.isFinite(tmdbId);

  const { getEntryByTmdbId, refreshCollection, showToast } = useCollection();
  const existingEntry = isValidId ? getEntryByTmdbId(tmdbId) : undefined;

  const [movie, setMovie] = useState<TmdbMovie | null>(null);
  const [loading, setLoading] = useState(isValidId);
  const [error, setError] = useState<string | null>(
    isValidId ? null : "Invalid movie ID."
  );
  const [editingMovie, setEditingMovie] = useState(false);

  useEffect(() => {
    if (!isValidId) return;
    let cancelled = false;
    movieApi
      .getMovieDetails(tmdbId)
      .then((data) => {
        if (!cancelled) setMovie(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load movie details");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tmdbId, isValidId]);

  if (loading) {
    return (
      <div className="space-y-6 pt-6">
        <div className="h-9 w-32 animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="aspect-[2/3] animate-pulse rounded-2xl bg-[var(--bg-elevated)]" />
          <div className="space-y-4 md:col-span-2">
            <div className="h-10 w-2/3 animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
            <div className="h-64 w-full animate-pulse rounded-2xl bg-[var(--bg-elevated)]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="pt-8">
        <EmptyState
          title="Movie not found"
          description={error || "We could not find details for this movie."}
          actionLabel="Back to Home"
          actionHref="/"
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-up w-full space-y-5 pt-5 sm:space-y-6 sm:pt-8">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="shonen-btn-sm inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[#fff8e8] px-3.5 text-xs font-black text-[#0a0f24]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {existingEntry?.status === "watched" && existingEntry.watchedAt && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#0a0f24] bg-[#fff8e8] px-2.5 py-1 text-xs font-black text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]">
              <Calendar className="h-3.5 w-3.5 text-[#ff7a1a]" />
              Watched {existingEntry.watchedAt}
            </span>
          )}
          {existingEntry && <StatusBadge status={existingEntry.status} size="md" />}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 xl:col-span-3">
          <div className="shonen-card mx-auto w-48 overflow-hidden rounded-[18px] bg-[#0d1b3d] p-1.5 sm:w-64 lg:w-full">
            <MoviePoster posterPath={movie.posterPath} title={movie.title} size="w780" />
          </div>

          <div className="shonen-panel mt-4 grid grid-cols-2 overflow-hidden rounded-[16px]">
            <div className="border-r-[3px] border-[#0a0f24] p-4">
              <span className="block text-[11px] font-black uppercase tracking-[0.1em] text-[#a04a00]">
                Your Rating
              </span>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-lg text-[#ff7a1a]">★</span>
                <span className="font-display text-3xl leading-none text-[#0a0f24]">
                  {existingEntry?.personalRating !== undefined ? (
                    <>
                      {existingEntry.personalRating.toFixed(1)}
                      <span className="ml-1 text-base text-[#5a4a2a]">/ 10</span>
                    </>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
            </div>

            <div className="p-4">
              <span className="block text-[11px] font-black uppercase tracking-[0.1em] text-[#a04a00]">
                TMDB Public
              </span>
              <div className="mt-1 flex items-center gap-1.5">
                <Star className="h-4 w-4 text-[#5a4a2a]" />
                <span className="font-display text-3xl leading-none text-[#0a0f24]">
                  {movie.voteAverage > 0 ? (
                    <>
                      {movie.voteAverage.toFixed(1)}
                      <span className="ml-1 text-base text-[#5a4a2a]">/ 10</span>
                    </>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-8 xl:col-span-9">
          <section className="shonen-panel rounded-[22px] p-5 sm:p-7">
            {editingMovie ? (
              <MovieInfoEditForm
                movie={movie}
                onCancel={() => setEditingMovie(false)}
                onSave={async (patch) => {
                  const updated = await movieApi.updateMovieDetails(movie.tmdbId, patch);
                  if (updated) {
                    setMovie(updated);
                  }
                  await refreshCollection();
                  showToast("Updated movie details");
                  setEditingMovie(false);
                }}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-black text-[#0a0f24]">
                    <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#0a0f24] bg-white px-2.5 py-1">
                      <Calendar className="h-3.5 w-3.5 text-[#ff7a1a]" />
                      {getReleaseYear(movie.releaseDate)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#0a0f24] bg-white px-2.5 py-1">
                      <Globe className="h-3.5 w-3.5 text-[#2d9bff]" />
                      {getLanguageLabel(movie.originalLanguage)} ({movie.originalLanguage})
                    </span>
                    {movie.runtime && (
                      <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#0a0f24] bg-white px-2.5 py-1">
                        <Clock className="h-3.5 w-3.5 text-[#e8392b]" />
                        {formatRuntime(movie.runtime)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingMovie(true)}
                    className="shonen-btn-sm inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-[#ffe14a] px-3.5 text-xs font-black text-[#0a0f24]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                <h1 className="font-display mt-3.5 text-4xl tracking-[0.04em] text-[#0a0f24] sm:text-5xl">
                  {movie.title}
                </h1>
                {movie.originalTitle && movie.originalTitle !== movie.title && (
                  <p className="mt-1 text-base font-extrabold text-[#5a4a2a]">
                    {movie.originalTitle}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {movie.genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-full border-2 border-[#0a0f24] bg-[#ffe14a] px-3 py-1 text-xs font-black text-[#0a0f24]"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                <p className="mt-4 text-sm font-bold leading-relaxed text-[#3b2e16] sm:text-base">
                  {movie.overview || "No synopsis available."}
                </p>
              </>
            )}
          </section>

          <DiaryEntryForm
            key={`${movie.tmdbId}-${existingEntry?._id ?? "new"}-${existingEntry?.updatedAt ?? "0"}`}
            movie={movie}
            existingEntry={existingEntry}
          />
        </div>
      </div>
    </div>
  );
}

function MovieInfoEditForm({
  movie,
  onCancel,
  onSave,
}: {
  movie: TmdbMovie;
  onCancel: () => void;
  onSave: (patch: Partial<TmdbMovie>) => Promise<void>;
}) {
  const initialYear = getReleaseYear(movie.releaseDate);
  const [title, setTitle] = useState(movie.title);
  const [originalTitle, setOriginalTitle] = useState(movie.originalTitle ?? "");
  const [releaseYear, setReleaseYear] = useState(initialYear === "TBA" ? "" : initialYear);
  const [originalLanguage, setOriginalLanguage] = useState(movie.originalLanguage || "en");
  const [runtime, setRuntime] = useState(movie.runtime ? String(movie.runtime) : "");
  const [posterPath, setPosterPath] = useState(movie.posterPath ?? "");
  const [genres, setGenres] = useState<string[]>(movie.genres ?? []);
  const [overview, setOverview] = useState(movie.overview ?? "");
  const [saving, setSaving] = useState(false);

  const genreChoices = Array.from(new Set([...GENRE_OPTIONS, ...genres]));
  const languageChoices = LANGUAGE_OPTIONS.some(
    (lang) => lang.code === originalLanguage
  )
    ? LANGUAGE_OPTIONS
    : [
        ...LANGUAGE_OPTIONS,
        { code: originalLanguage, label: getLanguageLabel(originalLanguage) },
      ];

  const toggleGenre = (genre: string) => {
    setGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const cleanYear = releaseYear.trim().slice(0, 4);
      const nextReleaseDate =
        /^\d{4}$/.test(cleanYear)
          ? cleanYear === initialYear && movie.releaseDate
            ? movie.releaseDate
            : `${cleanYear}-01-01`
          : "";
      const parsedRuntime = Number(runtime);
      await onSave({
        title: title.trim(),
        originalTitle: originalTitle.trim() || undefined,
        releaseDate: nextReleaseDate,
        originalLanguage,
        runtime:
          Number.isFinite(parsedRuntime) && parsedRuntime > 0
            ? Math.round(parsedRuntime)
            : undefined,
        posterPath: posterPath.trim() ? posterPath.trim() : null,
        genres,
        overview: overview.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="animate-fade-up space-y-4">
      <div className="flex items-center justify-between gap-3 border-b-2 border-[#0a0f24] pb-3">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-[#0a0f24]">
            Edit Movie Details
          </h2>
          <p className="text-xs font-bold text-[#5a4a2a]">
            Update title, release year, language, runtime, genres, or synopsis.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel editing movie details"
          className="shonen-btn-sm flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#0a0f24]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="edit-movie-title"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-[#5a4a2a]"
          >
            Movie Title *
          </label>
          <input
            id="edit-movie-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-white px-3 text-base font-bold text-[#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="edit-movie-original-title"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-[#5a4a2a]"
          >
            Original / Native Title
          </label>
          <input
            id="edit-movie-original-title"
            type="text"
            value={originalTitle}
            onChange={(e) => setOriginalTitle(e.target.value)}
            placeholder="Optional native script title"
            className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-white px-3 text-base font-bold text-[#0a0f24] placeholder:text-[#5a4a2a]/60 focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="edit-movie-year"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-[#5a4a2a]"
          >
            Release Year
          </label>
          <input
            id="edit-movie-year"
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={releaseYear}
            onChange={(e) => setReleaseYear(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="2024"
            className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-white px-3 text-base font-bold text-[#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="edit-movie-language"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-[#5a4a2a]"
          >
            Language
          </label>
          <select
            id="edit-movie-language"
            value={originalLanguage}
            onChange={(e) => setOriginalLanguage(e.target.value)}
            className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-white px-3 text-base font-bold text-[#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
          >
            {languageChoices.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="edit-movie-runtime"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-[#5a4a2a]"
          >
            Runtime (mins)
          </label>
          <input
            id="edit-movie-runtime"
            type="number"
            min={1}
            max={600}
            value={runtime}
            onChange={(e) => setRuntime(e.target.value)}
            placeholder="139"
            className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-white px-3 text-base font-bold text-[#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="edit-movie-poster"
          className="mb-1 block text-xs font-black uppercase tracking-wider text-[#5a4a2a]"
        >
          Poster Image URL (optional)
        </label>
        <input
          id="edit-movie-poster"
          type="text"
          value={posterPath}
          onChange={(e) => setPosterPath(e.target.value)}
          placeholder="https://... (leave blank for Shonen speed-line poster)"
          className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-white px-3 text-base font-bold text-[#0a0f24] placeholder:text-[#5a4a2a]/60 focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
        />
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-[#5a4a2a]">
          Genres
        </span>
        <div className="flex flex-wrap gap-1.5">
          {genreChoices.map((g) => {
            const active = genres.includes(g);
            return (
              <button
                key={g}
                type="button"
                onClick={() => toggleGenre(g)}
                className={`rounded-full border-2 border-[#0a0f24] px-3 py-1 text-xs font-black transition active:scale-95 ${
                  active
                    ? "bg-[#ff7a1a] text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]"
                    : "bg-white text-[#0a0f24] hover:bg-[#ffe14a]"
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          htmlFor="edit-movie-overview"
          className="mb-1 block text-xs font-black uppercase tracking-wider text-[#5a4a2a]"
        >
          Synopsis / Overview
        </label>
        <textarea
          id="edit-movie-overview"
          rows={3}
          value={overview}
          onChange={(e) => setOverview(e.target.value)}
          placeholder="Write a short synopsis..."
          className="w-full rounded-xl border-[3px] border-[#0a0f24] bg-white p-3 text-base font-bold text-[#0a0f24] placeholder:text-[#5a4a2a]/60 focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="shonen-btn-sm min-h-[44px] rounded-xl bg-white px-4 text-sm font-black text-[#0a0f24] disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || !title.trim()}
          className="shonen-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#ff7a1a] px-5 text-sm font-black text-[#0a0f24] disabled:opacity-60"
        >
          <Check className="h-4 w-4" />
          <span>{saving ? "Saving..." : "Save Movie Details"}</span>
        </button>
      </div>
    </form>
  );
}

function DiaryEntryForm({
  movie,
  existingEntry,
}: {
  movie: TmdbMovie;
  existingEntry?: MovieEntry;
}) {
  const router = useRouter();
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
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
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
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!existingEntry) return;
    setSaving(true);
    try {
      await removeMovie(existingEntry._id, existingEntry.title);
      router.push("/collection");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="shonen-card rounded-[22px] bg-[var(--bg-surface)] p-5 sm:p-7">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-[var(--text-primary)]">
            {existingEntry ? "Your Diary Entry" : "Add to Your MovieLook Diary"}
          </h2>
          <p className="text-xs font-bold text-[var(--text-muted)]">
            Your rating, watch status, and notes stay private to your collection.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
            Watch Status
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setStatus(opt)}
                className={`shonen-btn-sm rounded-xl px-3 py-2.5 text-sm font-black ${
                  status === opt
                    ? opt === "watched"
                      ? "bg-[#ffe14a] text-[#0a0f24]"
                      : "bg-[#2d9bff] text-[#0a0f24]"
                    : "bg-[#fff8e8] text-[#5a4a2a]"
                }`}
              >
                {STATUS_CONFIG[opt].label}
              </button>
            ))}
          </div>
        </div>

        {status === "watched" ? (
          <div className="animate-fade-up space-y-4">
            <RatingInput value={personalRating} onChange={setPersonalRating} />

            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setIsFavourite((p) => !p)}
                className={`shonen-btn-sm flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-black ${
                  isFavourite ? "bg-[#e8392b] text-white" : "bg-[#fff8e8] text-[#0a0f24]"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isFavourite ? "fill-white text-white" : ""}`}
                />
                <span>{isFavourite ? "Favourite Film" : "Mark as Favourite"}</span>
              </button>

              <WatchedDateInput value={watchedAt} onChange={setWatchedAt} />
            </div>

            <div>
              <label
                htmlFor="detail-review"
                className="mb-1.5 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]"
              >
                Personal Review / Memories
              </label>
              <textarea
                id="detail-review"
                rows={4}
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="Capture your thoughts, favorite scene, or rewatch notes..."
                className="w-full rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] p-3 text-base font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24] placeholder:text-[#5a4a2a]/70 focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
              />
            </div>
          </div>
        ) : (
          <p className="rounded-xl border-2 border-[#0a0f24] bg-[#fff8e8] px-4 py-3 text-xs font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24]">
            Saved to your Watchlist queue. Click <strong>Watched</strong> to add your personal rating, favourite, watched date, and review.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {existingEntry ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmOpen(true)}
              className="shonen-btn-sm inline-flex h-11 items-center gap-2 rounded-xl bg-[#e8392b] px-4 text-sm font-black text-white"
            >
              <Trash2 className="h-4 w-4" />
              <span>Remove from Collection</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={saving}
            className="shonen-btn min-h-[44px] rounded-xl bg-[#ff7a1a] px-6 text-sm font-black text-[#0a0f24] disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : existingEntry
                ? "Update Diary Entry"
                : "Add to Collection"}
          </button>
        </div>
      </form>

      {existingEntry && (
        <ConfirmRemoveModal
          open={confirmOpen}
          movieTitle={existingEntry.title}
          isRemoving={saving}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleRemove}
        />
      )}
    </section>
  );
}
