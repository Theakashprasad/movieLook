"use client";

import React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { MoviePoster } from "@/components/movie/MoviePoster";
import { StatusBadge } from "@/components/movie/StatusBadge";
import { getLanguageLabel, getReleaseYear } from "@/lib/constants";
import type { MovieEntry, TmdbMovie } from "@/types/movie";

interface MovieCardProps {
  movie: TmdbMovie;
  entry?: MovieEntry;
  onAction?: () => void;
  onToggleFavourite?: () => void;
}

export function MovieCard({
  movie,
  entry,
  onAction,
  onToggleFavourite,
}: MovieCardProps) {
  const year = getReleaseYear(movie.releaseDate);
  const langCode = (movie.originalLanguage || "en").toUpperCase();
  const genresText = movie.genres.slice(0, 2).join(", ") || "Film";

  return (
    <article className="group flex flex-col gap-1.5">
      {/* Poster Container */}
      <Link
        href={`/movies/${movie.tmdbId}`}
        className="shonen-card relative block overflow-hidden rounded-[14px] bg-[#0d1b3d] transition-transform duration-200 ease-out group-hover:-translate-y-1 active:scale-[0.98]"
      >
        <MoviePoster posterPath={movie.posterPath} title={movie.title} />

        {/* Top-left Status Pill */}
        {entry && (
          <div className="absolute left-1.5 top-1.5 z-10 sm:left-2 sm:top-2">
            <StatusBadge status={entry.status} />
          </div>
        )}

        {/* Top-right Language Tag + Favourite */}
        <div className="absolute right-1.5 top-1.5 z-10 flex items-center gap-1 sm:right-2 sm:top-2">
          {entry?.isFavourite && (
            <span
              title="Favourite"
              className="flex h-6 w-6 items-center justify-center rounded-lg border-2 border-[#0a0f24] bg-[#e8392b] text-white shadow-[2px_2px_0_#0a0f24] transition-transform duration-200 group-hover:scale-110"
            >
              <Heart className="h-3 w-3 fill-white text-white" />
            </span>
          )}
          <span
            title={getLanguageLabel(movie.originalLanguage)}
            className="rounded-lg border-2 border-[#0a0f24] bg-[#fff8e8] px-1.5 py-0.5 text-[10px] font-black tracking-wide text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]"
          >
            {langCode}
          </span>
        </div>
      </Link>

      {/* Metadata */}
      <div className="mt-1 flex flex-1 flex-col justify-between gap-2">
        <div>
          <Link
            href={`/movies/${movie.tmdbId}`}
            className="line-clamp-1 text-[15px] font-black text-[var(--text-primary)] transition hover:text-[#ff7a1a] sm:text-base"
          >
            {movie.title}
          </Link>
          <p className="mt-0.5 line-clamp-1 text-xs font-extrabold text-[var(--text-muted)]">
            {year} · {genresText}
          </p>
        </div>

        {/* Score + Action Row */}
        <div className="flex items-center justify-between gap-1.5">
          {entry?.personalRating !== undefined ? (
            <span className="inline-flex shrink-0 items-baseline gap-0.5 text-xs font-black text-[#b84a00] dark:text-[#ffe14a] sm:text-sm">
              <span className="text-[#ff7a1a] dark:text-[#ffe14a]">★</span>
              <span>{entry.personalRating.toFixed(1)}</span>
              <span className="text-[10px] font-extrabold text-[var(--text-muted)] sm:text-[11px]">
                /10
              </span>
            </span>
          ) : (
            <span className="truncate text-[11px] font-extrabold text-[var(--text-muted)] sm:text-xs">
              <span className="sm:hidden">Unrated</span>
              <span className="hidden sm:inline">Not rated</span>
            </span>
          )}

          <div className="flex shrink-0 items-center gap-1.5">
            {entry && onToggleFavourite && (
              <button
                type="button"
                onClick={onToggleFavourite}
                aria-label={
                  entry.isFavourite ? "Remove from favourites" : "Mark as favourite"
                }
                className={`shonen-btn-sm flex h-9 w-9 items-center justify-center rounded-[10px] ${
                  entry.isFavourite
                    ? "bg-[#e8392b] text-white"
                    : "bg-[#fff8e8] text-[#0a0f24]"
                }`}
              >
                <Heart
                  className={`h-4 w-4 transition-transform duration-200 ${
                    entry.isFavourite ? "scale-110 fill-white text-white" : ""
                  }`}
                />
              </button>
            )}

            {onAction && (
              <button
                type="button"
                onClick={onAction}
                aria-label={entry ? `Edit ${movie.title}` : `+ Add ${movie.title}`}
                className={`shonen-btn-sm min-h-[36px] rounded-[10px] px-2.5 text-xs font-black text-[#0a0f24] sm:px-3 sm:text-[13px] ${
                  entry ? "bg-[#ffe14a]" : "bg-[#ff7a1a]"
                }`}
              >
                {entry ? "Edit" : "+ Add"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function entryToTmdbMovie(entry: MovieEntry): TmdbMovie {
  return {
    tmdbId: entry.tmdbId,
    title: entry.title,
    originalTitle: entry.originalTitle,
    posterPath: entry.posterPath ?? null,
    releaseDate: entry.releaseDate ?? "",
    originalLanguage: entry.originalLanguage ?? "en",
    overview: entry.overview ?? "",
    genres: entry.genres ?? [],
    runtime: entry.runtime,
    voteAverage: entry.tmdbVoteAverage ?? 0,
    imdbId: entry.imdbId,
  };
}
