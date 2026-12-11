"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCollection } from "@/components/providers/CollectionProvider";
import { entryToTmdbMovie, MovieCard } from "@/components/movie/MovieCard";
import { MovieEntryModal } from "@/components/movie/MovieEntryModal";
import { EmptyState, MovieGrid, MovieGridSkeleton } from "@/components/movie/MovieGrid";
import { MovieSearchBar } from "@/components/movie/MovieSearchBar";
import { getLanguageLabel, getReleaseYear } from "@/lib/constants";
import type { MovieEntry, TmdbMovie } from "@/types/movie";

function HomeContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  return <HomeInner key={initialQuery} initialQuery={initialQuery} />;
}

function HomeInner({ initialQuery }: { initialQuery: string }) {
  const { entries, stats, isLoading, getEntryByTmdbId, updateMovie, openAddModal } =
    useCollection();

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [language, setLanguage] = useState("all");

  const [modalMovie, setModalMovie] = useState<TmdbMovie | null>(null);
  const [modalEntry, setModalEntry] = useState<MovieEntry | undefined>(undefined);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const availableLanguages = useMemo(() => {
    return Array.from(
      new Set(entries.map((e) => e.originalLanguage || "en"))
    ).sort();
  }, [entries]);

  const dbMovies = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (language !== "all" && (entry.originalLanguage || "") !== language) {
        return false;
      }
      if (q) {
        const hit =
          entry.title.toLowerCase().includes(q) ||
          entry.originalTitle?.toLowerCase().includes(q) ||
          entry.genres.some((g) => g.toLowerCase().includes(q)) ||
          getLanguageLabel(entry.originalLanguage).toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [entries, language, debouncedQuery]);

  // Featured movie card: highest-rated film from DB, or most recently saved DB entry
  const featuredEntry = stats.topRatedMovies[0] ?? entries[0];
  const featuredMovie = featuredEntry ? entryToTmdbMovie(featuredEntry) : null;
  const featuredScore =
    featuredEntry?.personalRating ?? featuredEntry?.tmdbVoteAverage ?? 0;
  const featuredRatingLabel =
    featuredScore > 0 ? `★ ${featuredScore.toFixed(1)} / 10` : "Not rated yet";

  const openModal = (movie: TmdbMovie, entry?: MovieEntry) => {
    setModalMovie(movie);
    setModalEntry(entry);
  };

  const handleToggleFav = async (entry: MovieEntry) => {
    await updateMovie(entry._id, { isFavourite: !entry.isFavourite });
  };

  const scrollToCatalog = () => {
    document.getElementById("movie-catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  const resetCatalogFilters = () => {
    setSearchQuery("");
    setDebouncedQuery("");
    setLanguage("all");
  };

  return (
    <div className="w-full">
      {/* Shonen Split Hero */}
      <section
        id="movie-search"
        className="grid grid-cols-1 items-center gap-7 pb-8 pt-6 sm:gap-9 sm:pb-10 sm:pt-8 md:gap-12 md:pb-12 md:pt-12 lg:grid-cols-[1.15fr_0.85fr]"
      >
        <div className="animate-fade-up">
          <span className="font-display inline-block -rotate-2 rounded-md border-[3px] border-[#0a0f24] bg-[#e8392b] px-3 py-0.5 text-xs tracking-[0.06em] text-white shadow-[3px_3px_0_#0a0f24] sm:px-3.5 sm:text-base">
            Your movie journey starts here!
          </span>

          <h1 className="font-display mt-3.5 mb-3 text-[40px] leading-[0.98] tracking-[0.04em] text-[var(--text-primary)] sm:mt-4 sm:mb-4 sm:text-[64px] xl:text-[78px]">
            Power up every film you{" "}
            <em
              className="animate-aura-pulse not-italic text-[#ffe14a]"
              style={{ textShadow: "4px 4px 0 #ff7a1a" }}
            >
              watch!
            </em>
          </h1>

          <p className="mb-5 max-w-[520px] text-sm font-bold leading-[1.7] text-[var(--text-muted)] sm:mb-6 sm:text-base">
            Search your personal movie database, add new films directly from TMDB,
            give each movie your own 0.5 to 10 rating, and track your top-rated
            favourites.
          </p>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-3">
            <div className="flex-1">
              <MovieSearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onSubmit={scrollToCatalog}
                placeholder="Search your saved movies by title, language or genre"
              />
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="shonen-btn min-h-[48px] w-full shrink-0 rounded-[10px] bg-[#2d9bff] px-6 text-sm font-black text-[#0a0f24] sm:min-h-[46px] sm:w-auto"
            >
              + Add from TMDB
            </button>
          </div>
        </div>

        {/* Shonen Featured Card from DB */}
        {featuredMovie && featuredEntry ? (
          <Link
            href={`/movies/${featuredMovie.tmdbId}`}
            style={{ animationDelay: "90ms" }}
            className="animate-fade-up shonen-feat group relative flex min-h-[230px] flex-col justify-end overflow-hidden rounded-[18px] p-4 pt-24 text-white transition-transform duration-200 hover:-translate-y-1 active:scale-[0.99] sm:min-h-[340px] sm:p-6 sm:pt-28"
          >
            {/* Spinning Top Emblem */}
            <span
              aria-hidden="true"
              className="shonen-top pointer-events-none absolute right-4 top-4 h-[76px] w-[76px] sm:right-6 sm:top-5 sm:h-[126px] sm:w-[126px]"
            />

            <span className="font-display absolute left-4 top-4 rounded-lg bg-[#0a0f24] px-3 py-1 text-xs tracking-[0.06em] text-[#ffe14a] sm:left-5 sm:text-base">
              {stats.topRatedMovies[0] ? "Top rated film" : "Latest in diary"}
            </span>

            <div className="relative z-10 max-w-md">
              <h2
                className="font-display my-1 text-3xl leading-none tracking-[0.04em] text-white sm:text-[44px]"
                style={{ textShadow: "3px 3px 0 #0a0f24" }}
              >
                {featuredMovie.title}
              </h2>
              <span
                className="font-display block text-lg tracking-[0.05em] text-[#ffe14a] sm:text-xl"
                style={{ textShadow: "2px 2px 0 #0a0f24" }}
              >
                Rating: {featuredRatingLabel}
              </span>
              <p
                className="mt-1 text-xs font-extrabold text-white/95 sm:text-sm"
                style={{ textShadow: "1px 1px 0 #0a0f24" }}
              >
                {getReleaseYear(featuredMovie.releaseDate)} ·{" "}
                {featuredMovie.genres.slice(0, 2).join(", ") || "Cinema"} ·{" "}
                {getLanguageLabel(featuredMovie.originalLanguage)}
              </p>
            </div>
          </Link>
        ) : (
          <button
            type="button"
            onClick={openAddModal}
            style={{ animationDelay: "90ms" }}
            className="animate-fade-up shonen-feat relative flex min-h-[230px] w-full flex-col justify-end overflow-hidden rounded-[18px] p-4 pt-24 text-left text-white transition-transform duration-200 hover:-translate-y-1 active:scale-[0.99] sm:min-h-[340px] sm:p-6 sm:pt-28"
          >
            <span
              aria-hidden="true"
              className="shonen-top pointer-events-none absolute right-4 top-4 h-[76px] w-[76px] sm:right-6 sm:top-5 sm:h-[126px] sm:w-[126px]"
            />
            <span className="font-display absolute left-4 top-4 rounded-lg bg-[#0a0f24] px-3 py-1 text-xs tracking-[0.06em] text-[#ffe14a] sm:left-5 sm:text-base">
              MongoDB Diary
            </span>
            <div className="relative z-10 max-w-md">
              <h2
                className="font-display my-1 text-3xl leading-none tracking-[0.04em] text-white sm:text-[44px]"
                style={{ textShadow: "3px 3px 0 #0a0f24" }}
              >
                Add Your First Film
              </h2>
              <p
                className="mt-1 text-xs font-extrabold text-white/95 sm:text-sm"
                style={{ textShadow: "1px 1px 0 #0a0f24" }}
              >
                Tap here or + Add Movie to search TMDB and save to your database.
              </p>
            </div>
          </button>
        )}
      </section>

      {/* 4-Card Shonen Stats Strip */}
      <section
        aria-label="Collection summary"
        style={{ animationDelay: "150ms" }}
        className="animate-fade-up mb-10 grid grid-cols-2 gap-3.5 sm:mb-14 sm:gap-4 lg:grid-cols-4"
      >
        <Link
          href="/collection?status=watched"
          className="shonen-panel group rounded-[14px] px-4 py-3.5 transition-transform duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#0a0f24] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none sm:px-5 sm:py-4"
        >
          <small className="block text-xs font-black uppercase tracking-wider text-[#a04a00]">
            Watched
          </small>
          <b className="font-display mt-0.5 block text-3xl leading-none text-[#0a0f24] sm:text-[42px]">
            {stats.watchedCount}
          </b>
        </Link>

        <Link
          href="/watchlist"
          className="shonen-panel group rounded-[14px] px-4 py-3.5 transition-transform duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#0a0f24] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none sm:px-5 sm:py-4"
        >
          <small className="block text-xs font-black uppercase tracking-wider text-[#a04a00]">
            Watchlist
          </small>
          <b className="font-display mt-0.5 block text-3xl leading-none text-[#0a0f24] sm:text-[42px]">
            {stats.watchlistCount}
          </b>
        </Link>

        <Link
          href="/collection"
          className="shonen-panel group rounded-[14px] px-4 py-3.5 transition-transform duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#0a0f24] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none sm:px-5 sm:py-4"
        >
          <small className="block text-xs font-black uppercase tracking-wider text-[#a04a00]">
            Avg rating
          </small>
          <b className="font-display mt-0.5 block text-3xl leading-none text-[#0a0f24] sm:text-[42px]">
            {stats.averageRating !== null ? (
              <>
                {stats.averageRating.toFixed(1)}
                <span className="ml-1 text-lg text-[#5a4a2a] sm:text-2xl">/ 10</span>
              </>
            ) : (
              "—"
            )}
          </b>
        </Link>

        <Link
          href="/collection?fav=1"
          className="shonen-panel group rounded-[14px] px-4 py-3.5 transition-transform duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#0a0f24] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none sm:px-5 sm:py-4"
        >
          <small className="block text-xs font-black uppercase tracking-wider text-[#a04a00]">
            Favourites
          </small>
          <b className="font-display mt-0.5 block text-3xl leading-none text-[#0a0f24] sm:text-[42px]">
            {stats.favouritesCount}
          </b>
        </Link>
      </section>

      {/* Your Saved Database Movies */}
      <section id="movie-catalog" className="mb-14 sm:mb-16">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl tracking-[0.04em] text-[var(--text-primary)] sm:text-[40px]">
              {debouncedQuery.trim()
                ? `Results for "${debouncedQuery.trim()}"`
                : "Your movie diary"}
            </h2>
            <p className="mt-0.5 text-sm font-bold text-[var(--text-muted)]">
              Movies saved in your database. Edit ratings or add more from TMDB.
            </p>
          </div>
          {(searchQuery.trim() !== "" || language !== "all") && (
            <button
              type="button"
              onClick={resetCatalogFilters}
              className="shonen-btn-sm min-h-[40px] rounded-[10px] bg-[#ffe14a] px-4 text-xs font-black text-[#0a0f24]"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Language Filter Chips from DB */}
        {availableLanguages.length > 0 && (
          <div className="no-scrollbar -mx-3.5 mb-5 flex flex-nowrap gap-2.5 overflow-x-auto px-3.5 py-1.5 sm:mx-0 sm:mb-7 sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0">
            <button
              type="button"
              onClick={() => setLanguage("all")}
              aria-pressed={language === "all"}
              className={`min-h-[38px] shrink-0 rounded-full border-[3px] border-[#0a0f24] px-4 text-sm font-black transition active:scale-95 ${
                language === "all"
                  ? "bg-[#ff7a1a] text-[#0a0f24] shadow-[3px_3px_0_#0a0f24]"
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
                  aria-pressed={active}
                  onClick={() => setLanguage(active ? "all" : code)}
                  className={`min-h-[38px] shrink-0 rounded-full border-[3px] border-[#0a0f24] px-4 text-sm font-black transition active:scale-95 ${
                    active
                      ? "bg-[#ff7a1a] text-[#0a0f24] shadow-[3px_3px_0_#0a0f24]"
                      : "bg-[#fff8e8] text-[#0a0f24] hover:bg-[#ffe14a]"
                  }`}
                >
                  {getLanguageLabel(code)}
                </button>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <MovieGridSkeleton count={6} />
        ) : entries.length === 0 ? (
          <EmptyState
            title="No movies in your database yet"
            description="Click + Add Movie to search TMDB and save your first film to MongoDB."
            actionLabel="+ Add Movie from TMDB"
            onAction={openAddModal}
          />
        ) : dbMovies.length === 0 ? (
          <EmptyState
            title="No matching saved movies"
            description="Try another search query, reset filters, or add a new movie from TMDB."
            actionLabel="Reset Filters"
            onAction={resetCatalogFilters}
          />
        ) : (
          <MovieGrid>
            {dbMovies.map((entry) => {
              const movie = entryToTmdbMovie(entry);
              const existing = getEntryByTmdbId(entry.tmdbId) ?? entry;
              return (
                <MovieCard
                  key={entry._id}
                  movie={movie}
                  entry={existing}
                  onAction={() => openModal(movie, existing)}
                  onToggleFavourite={() => handleToggleFav(existing)}
                />
              );
            })}
          </MovieGrid>
        )}
      </section>

      {/* Top Rated By You Ranking List */}
      {stats.topRatedMovies.length > 0 && (
        <section className="mb-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-3xl tracking-[0.04em] text-[var(--text-primary)] sm:text-[40px]">
                Top rated by you
              </h2>
              <p className="mt-0.5 text-sm font-bold text-[var(--text-muted)]">
                Your highest-rated films on a 0.5 to 10 scale.
              </p>
            </div>
            <Link
              href="/collection"
              className="shonen-btn inline-flex min-h-[42px] items-center rounded-[10px] bg-[#ffe14a] px-4 text-sm font-black text-[#0a0f24]"
            >
              View collection
            </Link>
          </div>

          <ol className="grid gap-3.5">
            {stats.topRatedMovies.slice(0, 5).map((entry, idx) => {
              const score = entry.personalRating ?? 0;
              const pct = Math.min(100, Math.max(5, score * 10));
              return (
                <li key={entry._id}>
                  <Link
                    href={`/movies/${entry.tmdbId}`}
                    className="shonen-panel grid grid-cols-[36px_1fr_auto] items-center gap-3 rounded-[14px] px-4 py-3 transition-transform duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#0a0f24] sm:grid-cols-[56px_1fr_minmax(100px,2fr)_110px] sm:gap-4"
                  >
                    <span
                      className="font-display text-3xl leading-none text-[#ff7a1a] sm:text-4xl"
                      style={{
                        WebkitTextStroke: "2px #0a0f24",
                        paintOrder: "stroke fill",
                      }}
                    >
                      {idx + 1}
                    </span>

                    <div className="min-w-0">
                      <b className="block truncate text-sm font-black text-[#0a0f24] sm:text-base">
                        {entry.title}
                      </b>
                      <small className="block truncate text-[11px] font-extrabold text-[#5a4a2a] sm:text-xs">
                        {getReleaseYear(entry.releaseDate)} ·{" "}
                        {getLanguageLabel(entry.originalLanguage)}
                      </small>
                      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full border-2 border-[#0a0f24] bg-white sm:hidden">
                        <span
                          style={{
                            width: `${pct}%`,
                            animationDelay: `${idx * 90}ms`,
                            background:
                              "linear-gradient(90deg, #2d9bff, #ffe14a, #ff7a1a)",
                          }}
                          className="animate-bar-grow block h-full"
                        />
                      </div>
                    </div>

                    <div className="hidden h-[18px] overflow-hidden rounded-full border-[3px] border-[#0a0f24] bg-white sm:block">
                      <span
                        style={{
                          width: `${pct}%`,
                          animationDelay: `${idx * 90}ms`,
                          background:
                            "linear-gradient(90deg, #2d9bff, #ffe14a, #ff7a1a)",
                        }}
                        className="animate-bar-grow block h-full"
                      />
                    </div>

                    <b className="font-display whitespace-nowrap text-right text-xl tracking-wide text-[#0a0f24] sm:text-2xl">
                      {score.toFixed(1)}
                      <span className="ml-1 text-sm text-[#5a4a2a] sm:text-base">
                        / 10
                      </span>
                    </b>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <MovieEntryModal
        open={Boolean(modalMovie)}
        onClose={() => setModalMovie(null)}
        movie={modalMovie}
        existingEntry={modalEntry}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<MovieGridSkeleton count={6} />}>
      <HomeContent />
    </Suspense>
  );
}
