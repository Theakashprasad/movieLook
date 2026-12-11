import type { TmdbMovie } from "@/types/movie";

const TMDB_API_BASE = "https://api.themoviedb.org/3";

function getTmdbAuth(): { bearer?: string; apiKey?: string } {
  return {
    bearer: process.env.TMDB_READ_ACCESS_TOKEN?.trim() || undefined,
    apiKey: process.env.TMDB_API_KEY?.trim() || undefined,
  };
}

export function isTmdbConfigured(): boolean {
  const { bearer, apiKey } = getTmdbAuth();
  return Boolean(bearer || apiKey);
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const { bearer, apiKey } = getTmdbAuth();
  if (!bearer && !apiKey) {
    throw new Error("TMDB credentials are not configured.");
  }

  const url = new URL(`${TMDB_API_BASE}${path}`);
  for (const [key, val] of Object.entries(params)) {
    if (val) url.searchParams.set(key, val);
  }
  if (!bearer && apiKey) {
    url.searchParams.set("api_key", apiKey);
  }

  const headers: HeadersInit = {
    Accept: "application/json",
  };
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  const res = await fetch(url.toString(), {
    headers,
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`TMDB request failed (${res.status}): ${text || res.statusText}`);
  }

  return (await res.json()) as T;
}

interface TmdbGenreListResponse {
  genres: Array<{ id: number; name: string }>;
}

interface TmdbSearchMovieRaw {
  id: number;
  title: string;
  original_title?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  original_language?: string;
  overview?: string;
  genre_ids?: number[];
  vote_average?: number;
  popularity?: number;
}

interface TmdbSearchResponse {
  results: TmdbSearchMovieRaw[];
}

interface TmdbMovieDetailRaw {
  id: number;
  title: string;
  original_title?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  original_language?: string;
  overview?: string;
  genres?: Array<{ id: number; name: string }>;
  runtime?: number | null;
  vote_average?: number;
  popularity?: number;
  imdb_id?: string | null;
}

let genreCache: Map<number, string> | null = null;
let genreReverseCache: Map<string, number> | null = null;

async function getGenreMaps(): Promise<{
  byId: Map<number, string>;
  byName: Map<string, number>;
}> {
  if (genreCache && genreReverseCache) {
    return { byId: genreCache, byName: genreReverseCache };
  }

  const data = await tmdbFetch<TmdbGenreListResponse>("/genre/movie/list", {
    language: "en-US",
  });
  const byId = new Map<number, string>();
  const byName = new Map<string, number>();

  for (const g of data.genres ?? []) {
    byId.set(g.id, g.name);
    byName.set(g.name.toLowerCase(), g.id);
  }

  genreCache = byId;
  genreReverseCache = byName;
  return { byId, byName };
}

function mapRawToTmdbMovie(
  raw: TmdbSearchMovieRaw,
  genreMap: Map<number, string>
): TmdbMovie {
  const genres = (raw.genre_ids ?? [])
    .map((id) => genreMap.get(id))
    .filter((name): name is string => Boolean(name));

  return {
    tmdbId: raw.id,
    title: raw.title,
    originalTitle:
      raw.original_title && raw.original_title !== raw.title
        ? raw.original_title
        : undefined,
    posterPath: raw.poster_path ?? null,
    backdropPath: raw.backdrop_path ?? null,
    releaseDate: raw.release_date ?? "",
    originalLanguage: raw.original_language ?? "en",
    overview: raw.overview ?? "",
    genres,
    voteAverage: Number((raw.vote_average ?? 0).toFixed(1)),
    popularity: raw.popularity,
  };
}

export async function searchTmdbMovies(
  query: string,
  filters?: { language?: string; year?: string; genre?: string; page?: number }
): Promise<TmdbMovie[]> {
  const q = query.trim();
  if (!q) {
    return [];
  }

  const { byId } = await getGenreMaps();
  const page = String(filters?.page && filters.page > 0 ? filters.page : 1);

  const params: Record<string, string> = {
    query: q,
    include_adult: "false",
    language: "en-US",
    page,
  };
  if (filters?.year && filters.year !== "all") {
    params.primary_release_year = filters.year;
  }

  const res = await tmdbFetch<TmdbSearchResponse>("/search/movie", params);
  let mapped = (res.results ?? []).map((item) => mapRawToTmdbMovie(item, byId));

  if (filters?.language && filters.language !== "all") {
    const target = filters.language.toLowerCase();
    mapped = mapped.filter(
      (m) => m.originalLanguage.toLowerCase() === target
    );
  }

  if (filters?.genre && filters.genre !== "all") {
    const targetGenre = filters.genre.toLowerCase();
    mapped = mapped.filter((m) =>
      m.genres.some((g) => g.toLowerCase() === targetGenre)
    );
  }

  return mapped;
}

export async function fetchTmdbMovieDetails(tmdbId: number): Promise<TmdbMovie | null> {
  if (!Number.isFinite(tmdbId) || tmdbId <= 0) return null;

  try {
    const raw = await tmdbFetch<TmdbMovieDetailRaw>(`/movie/${tmdbId}`, {
      language: "en-US",
    });

    return {
      tmdbId: raw.id,
      title: raw.title,
      originalTitle:
        raw.original_title && raw.original_title !== raw.title
          ? raw.original_title
          : undefined,
      posterPath: raw.poster_path ?? null,
      backdropPath: raw.backdrop_path ?? null,
      releaseDate: raw.release_date ?? "",
      originalLanguage: raw.original_language ?? "en",
      overview: raw.overview ?? "",
      genres: (raw.genres ?? []).map((g) => g.name),
      runtime: typeof raw.runtime === "number" && raw.runtime > 0 ? raw.runtime : undefined,
      voteAverage: Number((raw.vote_average ?? 0).toFixed(1)),
      popularity: raw.popularity,
      imdbId: raw.imdb_id?.trim() || undefined,
    };
  } catch {
    return null;
  }
}
