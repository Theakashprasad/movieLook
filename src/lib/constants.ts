import type { WatchStatus } from "@/types/movie";

export const LANGUAGE_OPTIONS: Array<{ code: string; label: string; native?: string }> = [
  { code: "ml", label: "Malayalam", native: "മലയാളം" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "en", label: "English" },
  { code: "ko", label: "Korean", native: "한국어" },
  { code: "ja", label: "Japanese", native: "日本語" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
];

export const GENRE_OPTIONS: string[] = [
  "Action",
  "Adventure",
  "Animation",
  "Comedy",
  "Crime",
  "Drama",
  "Family",
  "Fantasy",
  "Horror",
  "Mystery",
  "Romance",
  "Sci-Fi",
  "Thriller",
];

export const STATUS_CONFIG: Record<
  WatchStatus,
  { label: string; shortLabel: string; description: string }
> = {
  watched: {
    label: "Watched",
    shortLabel: "Watched",
    description: "Completed and logged in your diary",
  },
  watchlist: {
    label: "Watchlist",
    shortLabel: "Watchlist",
    description: "Saved to watch later",
  },
};

export function getLanguageLabel(code?: string): string {
  if (!code) return "Unknown";
  const match = LANGUAGE_OPTIONS.find(
    (item) => item.code.toLowerCase() === code.toLowerCase()
  );
  return match ? match.label : code.toUpperCase();
}

export function getReleaseYear(releaseDate?: string): string {
  if (!releaseDate) return "TBA";
  const year = releaseDate.slice(0, 4);
  return /^\d{4}$/.test(year) ? year : "TBA";
}

export function formatRuntime(minutes?: number): string {
  if (!minutes || minutes <= 0) return "—";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}
