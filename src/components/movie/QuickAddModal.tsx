"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Film, Heart, Plus, Search, Star, X } from "lucide-react";
import { useCollection } from "@/components/providers/CollectionProvider";
import { entryToTmdbMovie } from "@/components/movie/MovieCard";
import { MoviePoster } from "@/components/movie/MoviePoster";
import { RatingInput } from "@/components/movie/RatingInput";
import { WatchedDateInput } from "@/components/movie/WatchedDateInput";
import { movieApi } from "@/lib/api-client";
import {
  GENRE_OPTIONS,
  getLanguageLabel,
  getReleaseYear,
  LANGUAGE_OPTIONS,
  STATUS_CONFIG,
} from "@/lib/constants";
import type { MovieEntry, TmdbMovie, WatchStatus } from "@/types/movie";

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
}

const STATUS_OPTIONS: WatchStatus[] = ["watchlist", "watched"];

export function QuickAddModal({ open, onClose }: QuickAddModalProps) {
  if (!open || typeof document === "undefined") return null;
  return createPortal(<QuickAddModalInner onClose={onClose} />, document.body);
}

function QuickAddModalInner({ onClose }: { onClose: () => void }) {
  const { getEntryByTmdbId, addMovie, updateMovie } = useCollection();

  const [tab, setTab] = useState<"search" | "custom">("search");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TmdbMovie[]>([]);
  const [searching, setSearching] = useState(false);

  // Selected movie from catalog for Step 2 (rate/status/review)
  const [selectedMovie, setSelectedMovie] = useState<TmdbMovie | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<MovieEntry | undefined>(undefined);

  // Shared entry form fields
  const [status, setStatus] = useState<WatchStatus>("watchlist");
  const [personalRating, setPersonalRating] = useState<number | undefined>(8.0);
  const [isFavourite, setIsFavourite] = useState(false);
  const [review, setReview] = useState("");
  const [watchedAt, setWatchedAt] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [saving, setSaving] = useState(false);

  // Custom movie metadata fields
  const [customTitle, setCustomTitle] = useState("");
  const [customYear, setCustomYear] = useState("2026");
  const [customLang, setCustomLang] = useState("ml");
  const [customGenres, setCustomGenres] = useState<string[]>(["Drama"]);
  const [customPosterUrl, setCustomPosterUrl] = useState("");
  const [customOverview, setCustomOverview] = useState("");

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      movieApi
        .searchMovies(trimmed)
        .then((list) => {
          if (!cancelled) setResults(list);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleSelectCatalogMovie = (movie: TmdbMovie) => {
    const existing = getEntryByTmdbId(movie.tmdbId);
    setSelectedMovie(movie);
    setSelectedEntry(existing);
    if (existing) {
      setStatus(existing.status);
      setPersonalRating(existing.personalRating);
      setIsFavourite(existing.isFavourite);
      setReview(existing.review ?? "");
      setWatchedAt(existing.watchedAt ?? new Date().toISOString().slice(0, 10));
    } else {
      setStatus("watchlist");
      setPersonalRating(8.0);
      setIsFavourite(false);
      setReview("");
      setWatchedAt(new Date().toISOString().slice(0, 10));
    }
  };

  const handleSaveSelected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMovie) return;
    setSaving(true);
    const isWatched = status === "watched";
    try {
      if (selectedEntry) {
        await updateMovie(selectedEntry._id, {
          status,
          personalRating: isWatched ? (personalRating ?? null) : null,
          isFavourite: isWatched ? isFavourite : false,
          review: isWatched ? review : "",
          watchedAt: isWatched ? watchedAt || null : null,
        });
      } else {
        await addMovie({
          tmdbId: selectedMovie.tmdbId,
          status,
          personalRating: isWatched ? personalRating : undefined,
          isFavourite: isWatched ? isFavourite : false,
          review: isWatched ? review : undefined,
          watchedAt: isWatched ? watchedAt || undefined : undefined,
          movieSnapshot: selectedMovie,
        });
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const toggleCustomGenre = (genre: string) => {
    setCustomGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleSaveCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = customTitle.trim();
    if (!title) return;

    setSaving(true);
    try {
      const syntheticId = Date.now();
      const safeYear = /^\d{4}$/.test(customYear.trim())
        ? `${customYear.trim()}-01-01`
        : "2026-01-01";

      const snapshot: TmdbMovie = {
        tmdbId: syntheticId,
        title,
        posterPath: customPosterUrl.trim() || null,
        releaseDate: safeYear,
        originalLanguage: customLang,
        overview:
          customOverview.trim() || "Added manually to your MovieLook diary.",
        genres: customGenres.length > 0 ? customGenres : ["Drama"],
        voteAverage: 0,
      };

      const isWatched = status === "watched";
      await addMovie({
        tmdbId: syntheticId,
        status,
        personalRating: isWatched ? personalRating : undefined,
        isFavourite: isWatched ? isFavourite : false,
        review: isWatched ? review : undefined,
        watchedAt: isWatched ? watchedAt || undefined : undefined,
        movieSnapshot: snapshot,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-modal pb-safe flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border-[3px] border-[#0a0f24] bg-[var(--bg-surface)] shadow-[6px_6px_0_#0a0f24] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[var(--text-muted)]/40 sm:hidden"
        />
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-[#0a0f24] px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#ff7a1a] dark:text-[#ffe14a]">
              MovieLook Diary
            </p>
            <h2
              id="quick-add-title"
              className="font-display text-2xl tracking-wide text-[var(--text-primary)] sm:text-3xl"
            >
              {selectedMovie ? selectedMovie.title : "Add a Movie"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close add movie dialog"
            className="shonen-btn-sm rounded-xl bg-[#fff8e8] p-2 text-[#0a0f24]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher (hidden when reviewing selected catalog movie) */}
        {!selectedMovie && (
          <div className="flex gap-2.5 border-b-[3px] border-[#0a0f24] px-5 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => setTab("search")}
              className={`shonen-btn-sm min-h-[38px] rounded-full px-4 text-xs font-black ${
                tab === "search"
                  ? "bg-[#ff7a1a] text-[#0a0f24]"
                  : "bg-[#fff8e8] text-[#0a0f24]"
              }`}
            >
              Search Catalog
            </button>
            <button
              type="button"
              onClick={() => setTab("custom")}
              className={`shonen-btn-sm min-h-[38px] rounded-full px-4 text-xs font-black ${
                tab === "custom"
                  ? "bg-[#ff7a1a] text-[#0a0f24]"
                  : "bg-[#fff8e8] text-[#0a0f24]"
              }`}
            >
              Add Custom Movie
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {selectedMovie ? (
            <form onSubmit={handleSaveSelected} className="space-y-4">
              <div className="shonen-panel flex items-center justify-between gap-3 rounded-2xl p-3">
                <div className="flex items-center gap-3">
                  <div className="shonen-card w-12 shrink-0 overflow-hidden rounded-xl">
                    <MoviePoster
                      posterPath={selectedMovie.posterPath}
                      title={selectedMovie.title}
                      size="w185"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-black text-[#0a0f24]">
                      {selectedMovie.title}
                    </p>
                    <p className="text-xs font-bold text-[#5a4a2a]">
                      {getReleaseYear(selectedMovie.releaseDate)} ·{" "}
                      {getLanguageLabel(selectedMovie.originalLanguage)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMovie(null)}
                  className="shonen-btn-sm rounded-lg bg-[#ffe14a] px-3 py-1.5 text-xs font-black text-[#0a0f24]"
                >
                  Change
                </button>
              </div>

              <StatusSelector status={status} onChange={setStatus} />
              {status === "watched" ? (
                <div className="animate-fade-up space-y-4">
                  <RatingInput value={personalRating} onChange={setPersonalRating} />
                  <FavAndDateRow
                    isFavourite={isFavourite}
                    onToggleFav={() => setIsFavourite((p) => !p)}
                    watchedAt={watchedAt}
                    onDateChange={setWatchedAt}
                  />
                  <ReviewTextarea value={review} onChange={setReview} />
                </div>
              ) : (
                <p className="rounded-xl border-2 border-[#0a0f24] bg-[#fff8e8] px-4 py-3 text-xs font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24]">
                  Saved to your Watchlist queue. Click <strong>Watched</strong> to add your rating, favourite, date, and review.
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedMovie(null)}
                  className="shonen-btn-sm min-h-[44px] rounded-xl bg-[#fff8e8] px-4 text-sm font-black text-[#0a0f24]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="shonen-btn min-h-[44px] rounded-xl bg-[#ff7a1a] px-6 text-sm font-black text-[#0a0f24] disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : selectedEntry
                      ? "Save Changes"
                      : "Save to Diary"}
                </button>
              </div>
            </form>
          ) : tab === "search" ? (
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5a4a2a]" />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setQuery(nextVal);
                    if (!nextVal.trim()) {
                      setResults([]);
                      setSearching(false);
                    } else {
                      setSearching(true);
                    }
                  }}
                  placeholder="Search TMDB movies (e.g. Inception, Leo, Kumbalangi Nights)..."
                  className="h-12 w-full rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] pl-10 pr-4 text-base font-bold text-[#0a0f24] shadow-[4px_4px_0_#0a0f24] placeholder:text-[#5a4a2a]/70 focus:border-[#ff7a1a] focus:outline-none sm:h-11 sm:text-sm"
                />
              </div>

              {!query.trim() ? (
                <div className="shonen-panel rounded-2xl p-6 text-center">
                  <Search className="mx-auto h-8 w-8 text-[#ff7a1a]" />
                  <p className="font-display mt-2 text-xl tracking-wide text-[#0a0f24]">
                    Search TMDB Movies
                  </p>
                  <p className="mt-1 text-xs font-bold text-[#5a4a2a]">
                    Type any movie title above to search TMDB and save it to your database.
                  </p>
                </div>
              ) : searching ? (
                <div className="space-y-2.5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-20 animate-pulse rounded-xl bg-[var(--bg-elevated)]"
                    />
                  ))}
                </div>
              ) : results.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center">
                  <Film className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
                  <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                    No catalog match for &ldquo;{query}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    You can add it manually right now.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomTitle(query);
                      setTab("custom");
                    }}
                    className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-coral)] px-4 text-xs font-bold text-[#052e16]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add &ldquo;{query || "movie"}&rdquo; manually</span>
                  </button>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {results.map((movie) => {
                    const existing = getEntryByTmdbId(movie.tmdbId);
                    const displayMovie = existing
                      ? entryToTmdbMovie(existing)
                      : movie;
                    return (
                      <li
                        key={movie.tmdbId}
                        className="shonen-panel flex items-center justify-between gap-3 rounded-xl p-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="shonen-card w-11 shrink-0 overflow-hidden rounded-lg">
                            <MoviePoster
                              posterPath={displayMovie.posterPath}
                              title={displayMovie.title}
                              size="w185"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-black text-[#0a0f24]">
                              {displayMovie.title}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#5a4a2a]">
                              <span className="inline-flex items-center gap-1 rounded-md border-2 border-[#0a0f24] bg-[#ffe14a] px-1.5 py-0.5 text-[11px] font-black text-[#0a0f24] shadow-[1.5px_1.5px_0_#0a0f24]">
                                <Star className="h-3 w-3 fill-[#ff7a1a] text-[#0a0f24]" />
                                <span>
                                  {displayMovie.voteAverage > 0
                                    ? `${displayMovie.voteAverage.toFixed(1)} / 10`
                                    : "Unrated"}
                                </span>
                                <span className="text-[9px] uppercase text-[#5a4a2a]">
                                  TMDB
                                </span>
                              </span>
                              <span className="truncate">
                                {getReleaseYear(displayMovie.releaseDate)} ·{" "}
                                {getLanguageLabel(displayMovie.originalLanguage)} ·{" "}
                                {displayMovie.genres.slice(0, 2).join(", ") || "Film"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectCatalogMovie(movie)}
                          className={`shonen-btn-sm inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-[10px] px-3.5 text-xs font-black text-[#0a0f24] ${
                            existing ? "bg-[#ffe14a]" : "bg-[#ff7a1a]"
                          }`}
                        >
                          {existing ? (
                            <>
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                              <span>Edit</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5 stroke-[3]" />
                              <span>Select</span>
                            </>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <form onSubmit={handleSaveCustom} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="custom-title"
                    className="mb-1 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    Movie Title *
                  </label>
                  <input
                    id="custom-title"
                    type="text"
                    required
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g. Premalu"
                    className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] px-3 text-base font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-year"
                    className="mb-1 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    Year
                  </label>
                  <input
                    id="custom-year"
                    type="text"
                    maxLength={4}
                    value={customYear}
                    onChange={(e) => setCustomYear(e.target.value)}
                    placeholder="2024"
                    className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] px-3 text-base font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="custom-lang"
                    className="mb-1 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    Original Language
                  </label>
                  <select
                    id="custom-lang"
                    value={customLang}
                    onChange={(e) => setCustomLang(e.target.value)}
                    className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] px-3 text-base font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
                  >
                    {LANGUAGE_OPTIONS.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.label} ({lang.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="custom-poster"
                    className="mb-1 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    Poster URL (Optional)
                  </label>
                  <input
                    id="custom-poster"
                    type="url"
                    value={customPosterUrl}
                    onChange={(e) => setCustomPosterUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] px-3 text-base font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
                  Genres
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {GENRE_OPTIONS.map((g) => {
                    const active = customGenres.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleCustomGenre(g)}
                        className={`rounded-full border-2 border-[#0a0f24] px-3 py-1 text-xs font-black transition ${
                          active
                            ? "bg-[#ff7a1a] text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]"
                            : "bg-[#fff8e8] text-[#0a0f24] hover:bg-[#ffe14a]"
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
                  htmlFor="custom-overview"
                  className="mb-1 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]"
                >
                  Short Synopsis (Optional)
                </label>
                <input
                  id="custom-overview"
                  type="text"
                  value={customOverview}
                  onChange={(e) => setCustomOverview(e.target.value)}
                  placeholder="Brief description of the movie..."
                  className="h-11 w-full rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] px-3 text-base font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
                />
              </div>

              <StatusSelector status={status} onChange={setStatus} />
              {status === "watched" ? (
                <div className="animate-fade-up space-y-4">
                  <RatingInput value={personalRating} onChange={setPersonalRating} />
                  <FavAndDateRow
                    isFavourite={isFavourite}
                    onToggleFav={() => setIsFavourite((p) => !p)}
                    watchedAt={watchedAt}
                    onDateChange={setWatchedAt}
                  />
                  <ReviewTextarea value={review} onChange={setReview} />
                </div>
              ) : (
                <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-4 py-3 text-xs text-[var(--text-secondary)]">
                  Saved to your Watchlist queue. Click <strong className="text-[var(--text-primary)]">Watched</strong> to add your rating, favourite, date, and review.
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="shonen-btn-sm min-h-[44px] rounded-xl bg-[#fff8e8] px-4 text-sm font-black text-[#0a0f24]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !customTitle.trim()}
                  className="shonen-btn min-h-[44px] rounded-xl bg-[#ff7a1a] px-6 text-sm font-black text-[#0a0f24] disabled:opacity-50"
                >
                  {saving ? "Adding..." : "Add to Collection"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusSelector({
  status,
  onChange,
}: {
  status: WatchStatus;
  onChange: (status: WatchStatus) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
        Watch Status
      </label>
      <div className="grid grid-cols-2 gap-2.5">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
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
  );
}

function FavAndDateRow({
  isFavourite,
  onToggleFav,
  watchedAt,
  onDateChange,
}: {
  isFavourite: boolean;
  onToggleFav: () => void;
  watchedAt: string;
  onDateChange: (val: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
      <button
        type="button"
        onClick={onToggleFav}
        className={`shonen-btn-sm flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-black ${
          isFavourite ? "bg-[#e8392b] text-white" : "bg-[#fff8e8] text-[#0a0f24]"
        }`}
      >
        <Heart
          className={`h-4 w-4 ${isFavourite ? "fill-white text-white" : ""}`}
        />
        <span>{isFavourite ? "Marked Favourite" : "Add to Favourites"}</span>
      </button>

      <WatchedDateInput value={watchedAt} onChange={onDateChange} />
    </div>
  );
}

function ReviewTextarea({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <label
        htmlFor="quick-add-review"
        className="mb-1.5 block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]"
      >
        Personal Notes / Review
      </label>
      <textarea
        id="quick-add-review"
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Write what stood out or why you're saving this movie..."
        className="w-full rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] p-3 text-base font-bold text-[#0a0f24] shadow-[3px_3px_0_#0a0f24] placeholder:text-[#5a4a2a]/70 focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
      />
    </div>
  );
}
