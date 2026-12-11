import { getLanguageLabel } from "@/lib/constants";
import type { CollectionStats, MovieEntry } from "@/types/movie";

export const EMPTY_COLLECTION_STATS: CollectionStats = {
  totalSaved: 0,
  watchedCount: 0,
  watchlistCount: 0,
  favouritesCount: 0,
  ratedCount: 0,
  averageRating: null,
  favouriteGenre: null,
  totalHoursWatched: 0,
  genreBreakdown: [],
  languageBreakdown: [],
  topRatedMovies: [],
  recentlyAdded: [],
  ratingDistribution: [
    { bucket: "9–10", count: 0 },
    { bucket: "7–8.5", count: 0 },
    { bucket: "5–6.5", count: 0 },
    { bucket: "0.5–4.5", count: 0 },
  ],
};

export function computeStatsFromEntries(entries: MovieEntry[]): CollectionStats {
  const watched = entries.filter((e) => e.status === "watched");
  const watchlist = entries.filter((e) => e.status === "watchlist");
  const favourites = entries.filter((e) => e.isFavourite);
  const rated = entries.filter(
    (e) => typeof e.personalRating === "number" && e.personalRating > 0
  );

  const avg =
    rated.length > 0
      ? Number(
          (
            rated.reduce((sum, e) => sum + (e.personalRating ?? 0), 0) / rated.length
          ).toFixed(2)
        )
      : null;

  const totalMinutes = watched.reduce((sum, e) => sum + (e.runtime ?? 0), 0);
  const totalHoursWatched = Math.round(totalMinutes / 60);

  const genreCounts = new Map<string, number>();
  for (const entry of entries) {
    for (const genre of entry.genres) {
      genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1);
    }
  }
  const genreBreakdown = Array.from(genreCounts.entries())
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count);

  const languageCounts = new Map<string, number>();
  for (const entry of entries) {
    const code = entry.originalLanguage || "en";
    languageCounts.set(code, (languageCounts.get(code) ?? 0) + 1);
  }
  const languageBreakdown = Array.from(languageCounts.entries())
    .map(([language, count]) => ({
      language,
      label: getLanguageLabel(language),
      count,
    }))
    .sort((a, b) => b.count - a.count);

  const topRatedMovies = [...rated]
    .sort((a, b) => (b.personalRating ?? 0) - (a.personalRating ?? 0))
    .slice(0, 6);

  const recentlyAdded = [...entries]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  const buckets = [
    { label: "9–10", min: 9, max: 10 },
    { label: "7–8.5", min: 7, max: 8.9 },
    { label: "5–6.5", min: 5, max: 6.9 },
    { label: "0.5–4.5", min: 0.5, max: 4.9 },
  ];
  const ratingDistribution = buckets.map((b) => ({
    bucket: b.label,
    count: rated.filter(
      (e) => (e.personalRating ?? 0) >= b.min && (e.personalRating ?? 0) <= b.max
    ).length,
  }));

  return {
    totalSaved: entries.length,
    watchedCount: watched.length,
    watchlistCount: watchlist.length,
    favouritesCount: favourites.length,
    ratedCount: rated.length,
    averageRating: avg,
    favouriteGenre: genreBreakdown[0]?.genre ?? null,
    totalHoursWatched,
    genreBreakdown,
    languageBreakdown,
    topRatedMovies,
    recentlyAdded,
    ratingDistribution,
  };
}
