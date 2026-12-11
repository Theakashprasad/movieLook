"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownUp,
  ChevronDown,
  Film,
  Globe,
  Heart,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  X,
} from "lucide-react";
import { useCollection } from "@/components/providers/CollectionProvider";
import { entryToTmdbMovie, MovieCard } from "@/components/movie/MovieCard";
import { MovieEntryModal } from "@/components/movie/MovieEntryModal";
import { EmptyState, MovieGrid, MovieGridSkeleton } from "@/components/movie/MovieGrid";
import { MovieSearchBar } from "@/components/movie/MovieSearchBar";
import { getLanguageLabel } from "@/lib/constants";
import type { CollectionQueryParams, MovieEntry, TmdbMovie, WatchStatus } from "@/types/movie";

const STATUS_TABS: Array<{ value: WatchStatus | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "watchlist", label: "Watchlist" },
  { value: "watched", label: "Watched" },
];

const SORT_LABELS: Record<NonNullable<CollectionQueryParams["sort"]>, string> = {
  recent: "Recently Added",
  rating_desc: "Highest Rated (You)",
  rating_asc: "Lowest Rated (You)",
  watched_desc: "Recently Watched",
  year_desc: "Release Year",
  title_asc: "Title A–Z",
};

function CollectionContent() {
  const searchParams = useSearchParams();
  const initialStatus = (searchParams.get("status") as WatchStatus | null) || "all";
  const initialFav = searchParams.get("fav") === "1";

  const { entries, isLoading, updateMovie } = useCollection();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<WatchStatus | "all">(
    ["watched", "watchlist"].includes(initialStatus) ? initialStatus : "all"
  );
  const [language, setLanguage] = useState("all");
  const [genre, setGenre] = useState("all");
  const [favouritesOnly, setFavouritesOnly] = useState(initialFav);
  const [sort, setSort] = useState<NonNullable<CollectionQueryParams["sort"]>>("recent");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [modalMovie, setModalMovie] = useState<TmdbMovie | null>(null);
  const [modalEntry, setModalEntry] = useState<MovieEntry | undefined>(undefined);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen]);

  const availableLanguages = useMemo(() => {
    return Array.from(
      new Set(entries.map((e) => e.originalLanguage || "en"))
    ).sort();
  }, [entries]);

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => e.genres.forEach((g) => set.add(g)));
    return Array.from(set).sort();
  }, [entries]);

  const statusCounts = useMemo(
    () => ({
      all: entries.length,
      watchlist: entries.filter((e) => e.status === "watchlist").length,
      watched: entries.filter((e) => e.status === "watched").length,
    }),
    [entries]
  );

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = entries.filter((entry) => {
      if (status !== "all" && entry.status !== status) return false;
      if (favouritesOnly && !entry.isFavourite) return false;
      if (language !== "all" && (entry.originalLanguage || "") !== language) return false;
      if (genre !== "all" && !entry.genres.includes(genre)) return false;
      if (q) {
        const hit =
          entry.title.toLowerCase().includes(q) ||
          entry.originalTitle?.toLowerCase().includes(q) ||
          entry.review?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sort) {
        case "rating_desc":
          return (b.personalRating ?? -1) - (a.personalRating ?? -1);
        case "rating_asc":
          return (a.personalRating ?? 99) - (b.personalRating ?? 99);
        case "title_asc":
          return a.title.localeCompare(b.title);
        case "year_desc":
          return (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "");
        case "watched_desc":
          return (b.watchedAt ?? b.updatedAt).localeCompare(a.watchedAt ?? a.updatedAt);
        case "recent":
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
  }, [entries, status, favouritesOnly, language, genre, search, sort]);

  const activeFilterCount =
    (status !== "all" ? 1 : 0) +
    (favouritesOnly ? 1 : 0) +
    (language !== "all" ? 1 : 0) +
    (genre !== "all" ? 1 : 0) +
    (sort !== "recent" ? 1 : 0);

  const resetAll = () => {
    setSearch("");
    setStatus("all");
    setLanguage("all");
    setGenre("all");
    setFavouritesOnly(false);
    setSort("recent");
  };

  return (
    <>
      <div className="animate-fade-up w-full space-y-5 pt-5 sm:space-y-6 sm:pt-8">
        {/* Shonen Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="font-display inline-block -rotate-2 rounded-md border-[3px] border-[#0a0f24] bg-[#ff7a1a] px-3 py-0.5 text-sm tracking-[0.06em] text-[#0a0f24] shadow-[3px_3px_0_#0a0f24]">
              Personal archive
            </span>
            <h1 className="font-display mt-2.5 text-4xl tracking-[0.04em] text-[var(--text-primary)] sm:text-5xl">
              My Collection
            </h1>
            <p className="mt-1 text-sm font-bold text-[var(--text-muted)]">
              Browse, filter, and sort every film saved in your personal diary.
            </p>
          </div>
          <span className="inline-flex w-fit items-center rounded-xl border-[3px] border-[#0a0f24] bg-[#ffe14a] px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-[#0a0f24] shadow-[3px_3px_0_#0a0f24]">
            {filteredEntries.length} of {entries.length} saved
          </span>
        </div>

        {/* Search + Filter Drawer Trigger Row */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex-1">
            <MovieSearchBar
              value={search}
              onChange={setSearch}
              placeholder="Filter your collection by title or review notes"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className={`shonen-btn inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-black text-[#0a0f24] ${
              activeFilterCount > 0 ? "bg-[#ff7a1a]" : "bg-[#fff8e8]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#0a0f24] bg-[#ffe14a] px-1.5 text-[11px] font-black text-[#0a0f24]">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Active Filter Chips Summary */}
        {activeFilterCount > 0 && (
          <div className="animate-fade-in flex flex-wrap items-center gap-2">
            {status !== "all" && (
              <ActiveChip
                label={`Status: ${status === "watchlist" ? "Watchlist" : "Watched"}`}
                onClear={() => setStatus("all")}
              />
            )}
            {favouritesOnly && (
              <ActiveChip
                label="Favourites Only"
                onClear={() => setFavouritesOnly(false)}
              />
            )}
            {language !== "all" && (
              <ActiveChip
                label={`Language: ${getLanguageLabel(language)}`}
                onClear={() => setLanguage("all")}
              />
            )}
            {genre !== "all" && (
              <ActiveChip
                label={`Genre: ${genre}`}
                onClear={() => setGenre("all")}
              />
            )}
            {sort !== "recent" && (
              <ActiveChip
                label={`Sort: ${SORT_LABELS[sort]}`}
                onClear={() => setSort("recent")}
              />
            )}
            <button
              type="button"
              onClick={resetAll}
              className="ml-1 text-xs font-black text-[#ff7a1a] hover:underline dark:text-[#ffe14a]"
            >
              Reset all
            </button>
          </div>
        )}

        {/* Collection Grid */}
        {isLoading ? (
          <MovieGridSkeleton count={10} />
        ) : entries.length === 0 ? (
          <EmptyState
            title="No movies saved yet"
            description="Browse movies on Home and save them to build your personal MovieLook collection."
            actionLabel="Browse Movies"
            actionHref="/"
          />
        ) : filteredEntries.length === 0 ? (
          <EmptyState
            title="No entries match these filters"
            description="Clear one or more filters to view your saved movies."
            actionLabel="Clear Filters"
            onAction={resetAll}
          />
        ) : (
          <MovieGrid>
            {filteredEntries.map((entry) => {
              const tmdb = entryToTmdbMovie(entry);
              return (
                <MovieCard
                  key={entry._id}
                  movie={tmdb}
                  entry={entry}
                  onAction={() => {
                    setModalMovie(tmdb);
                    setModalEntry(entry);
                  }}
                  onToggleFavourite={() =>
                    updateMovie(entry._id, { isFavourite: !entry.isFavourite })
                  }
                />
              );
            })}
          </MovieGrid>
        )}
      </div>

      {/* Full-Screen-Height Right Side Filter & Sort Drawer */}
      {isDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="filter-drawer-title"
          className="animate-fade-in fixed inset-0 z-50 flex h-dvh justify-end bg-black/70 backdrop-blur-sm"
          onClick={() => setIsDrawerOpen(false)}
        >
          <aside
            className="animate-drawer-right flex h-dvh max-h-dvh w-[92vw] max-w-[400px] flex-col border-l-[3px] border-[#0a0f24] bg-[var(--bg-surface)] shadow-[-6px_0_0_#0a0f24]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="pt-safe flex items-center justify-between gap-3 border-b-[3px] border-[#0a0f24] px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#0a0f24] bg-[#ffe14a] text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <div>
                  <h2
                    id="filter-drawer-title"
                    className="font-display text-2xl tracking-wide text-[var(--text-primary)]"
                  >
                    Filter &amp; Sort
                  </h2>
                  <p className="text-xs font-bold text-[var(--text-muted)]">
                    Showing {filteredEntries.length} of {entries.length} films
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Close filters sidebar"
                className="shonen-btn-sm flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff8e8] text-[#0a0f24]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
              {/* Watch Status Segmented Control */}
              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] text-[var(--text-muted)]">
                  <Film className="h-3.5 w-3.5 text-[#ff7a1a]" />
                  <span>Watch Status</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {STATUS_TABS.map((tab) => {
                    const active = status === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        onClick={() => setStatus(tab.value)}
                        className={`shonen-btn-sm flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-black sm:px-2 sm:text-xs ${
                          active
                            ? tab.value === "watchlist"
                              ? "bg-[#2d9bff] text-[#0a0f24]"
                              : tab.value === "watched"
                                ? "bg-[#ffe14a] text-[#0a0f24]"
                                : "bg-[#ff7a1a] text-[#0a0f24]"
                            : "bg-[#fff8e8] text-[#0a0f24]"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span className="rounded-full border border-[#0a0f24] bg-white px-1.5 text-[10px] font-black text-[#0a0f24]">
                          {statusCounts[tab.value]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Favourites Toggle Switch */}
              <section>
                <button
                  type="button"
                  role="switch"
                  aria-checked={favouritesOnly}
                  onClick={() => setFavouritesOnly((prev) => !prev)}
                  className={`shonen-panel flex w-full items-center justify-between rounded-2xl p-3.5 text-left transition-transform duration-150 active:scale-[0.99] ${
                    favouritesOnly ? "!bg-[#ffe14a]" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#0a0f24] ${
                        favouritesOnly
                          ? "bg-[#e8392b] text-white"
                          : "bg-white text-[#0a0f24]"
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${favouritesOnly ? "fill-white text-white" : ""}`}
                      />
                    </span>
                    <div>
                      <span className="block text-sm font-black text-[#0a0f24]">
                        Favourites Only
                      </span>
                      <span className="block text-xs font-bold text-[#5a4a2a]">
                        Show only movies marked with a heart
                      </span>
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-[#0a0f24] transition-colors duration-200 ${
                      favouritesOnly ? "bg-[#e8392b]" : "bg-[#ffecc7]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full border border-[#0a0f24] bg-white transition-transform duration-200 ${
                        favouritesOnly ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </span>
                </button>
              </section>

              {/* Sort Dropdown */}
              <section className="space-y-2.5">
                <label
                  htmlFor="drawer-sort-order"
                  className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] text-[var(--text-muted)]"
                >
                  <ArrowDownUp className="h-3.5 w-3.5 text-[#ff7a1a]" />
                  <span>Sort Order</span>
                </label>
                <div className="relative">
                  <select
                    id="drawer-sort-order"
                    value={sort}
                    onChange={(e) =>
                      setSort(e.target.value as NonNullable<CollectionQueryParams["sort"]>)
                    }
                    className="h-11 w-full appearance-none rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] pl-3.5 pr-10 text-sm font-black text-[#0a0f24] shadow-[4px_4px_0_#0a0f24] outline-none transition focus:border-[#ff7a1a]"
                  >
                    {Object.entries(SORT_LABELS).map(([val, label]) => (
                      <option
                        key={val}
                        value={val}
                        className="bg-[#fff8e8] text-[#0a0f24]"
                      >
                        {label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0a0f24]"
                  />
                </div>
              </section>

              {/* Original Language Chips */}
              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] text-[var(--text-muted)]">
                  <Globe className="h-3.5 w-3.5 text-[#ff7a1a]" />
                  <span>Language</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setLanguage("all")}
                    className={`min-h-[34px] rounded-full border-2 border-[#0a0f24] px-3 text-xs font-black transition active:scale-95 ${
                      language === "all"
                        ? "bg-[#ff7a1a] text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]"
                        : "bg-[#fff8e8] text-[#0a0f24] hover:bg-[#ffe14a]"
                    }`}
                  >
                    All
                  </button>
                  {availableLanguages.map((code) => {
                    const active = language === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLanguage(active ? "all" : code)}
                        className={`min-h-[34px] rounded-full border-2 border-[#0a0f24] px-3 text-xs font-black transition active:scale-95 ${
                          active
                            ? "bg-[#ff7a1a] text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]"
                            : "bg-[#fff8e8] text-[#0a0f24] hover:bg-[#ffe14a]"
                        }`}
                      >
                        {getLanguageLabel(code)}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Genre Chips */}
              {availableGenres.length > 0 && (
                <section className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] text-[var(--text-muted)]">
                    <Tag className="h-3.5 w-3.5 text-[#ff7a1a]" />
                    <span>Genre</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setGenre("all")}
                      className={`min-h-[34px] rounded-full border-2 border-[#0a0f24] px-3 text-xs font-black transition active:scale-95 ${
                        genre === "all"
                          ? "bg-[#ff7a1a] text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]"
                          : "bg-[#fff8e8] text-[#0a0f24] hover:bg-[#ffe14a]"
                      }`}
                    >
                      All
                    </button>
                    {availableGenres.map((g) => {
                      const active = genre === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGenre(active ? "all" : g)}
                          className={`min-h-[34px] rounded-full border-2 border-[#0a0f24] px-3 text-xs font-black transition active:scale-95 ${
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
                </section>
              )}
            </div>

            {/* Sticky Drawer Footer */}
            <div className="pb-safe flex items-center gap-2.5 border-t-[3px] border-[#0a0f24] bg-[var(--bg-surface)] p-4 sm:px-6">
              <button
                type="button"
                disabled={activeFilterCount === 0 && search.trim() === ""}
                onClick={resetAll}
                className="shonen-btn-sm inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#fff8e8] px-4 text-sm font-black text-[#0a0f24] disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="shonen-btn min-h-[44px] flex-1 rounded-xl bg-[#ff7a1a] px-4 text-sm font-black text-[#0a0f24]"
              >
                Apply · {filteredEntries.length}{" "}
                {filteredEntries.length === 1 ? "movie" : "movies"}
              </button>
            </div>
          </aside>
        </div>
      )}

      <MovieEntryModal
        open={Boolean(modalMovie)}
        onClose={() => setModalMovie(null)}
        movie={modalMovie}
        existingEntry={modalEntry}
      />
    </>
  );
}

function ActiveChip({
  label,
  onClear,
}: {
  label: string;
  onClear: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClear}
      className="shonen-btn-sm inline-flex items-center gap-1.5 rounded-full bg-[#ffe14a] px-3 py-1 text-xs font-black text-[#0a0f24]"
    >
      <span>{label}</span>
      <X className="h-3 w-3" />
    </button>
  );
}

export default function CollectionPage() {
  return (
    <Suspense fallback={<MovieGridSkeleton count={10} />}>
      <CollectionContent />
    </Suspense>
  );
}
