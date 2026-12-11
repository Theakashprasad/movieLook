const TMDB_IMAGE_BASE =
  process.env.NEXT_PUBLIC_TMDB_IMAGE_BASE_URL || "https://image.tmdb.org/t/p";

export type TmdbPosterSize = "w185" | "w342" | "w500" | "w780" | "original";

export const POSTER_PLACEHOLDER = "/images/poster-placeholder.svg";

/**
 * Resolves a TMDB poster path or full URL into a displayable image URL.
 * Falls back to the local poster placeholder SVG when posterPath is missing.
 */
export function getPosterUrl(
  posterPath?: string | null,
  size: TmdbPosterSize = "w500"
): string {
  if (!posterPath || !posterPath.trim()) {
    return POSTER_PLACEHOLDER;
  }

  const trimmed = posterPath.trim();

  // Already a complete URL
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  // Standard TMDB relative path (e.g. "/abc123.jpg")
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${TMDB_IMAGE_BASE}/${size}${normalizedPath}`;
}
