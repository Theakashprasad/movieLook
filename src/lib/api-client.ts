import type {
  ApiResponse,
  CollectionQueryParams,
  CollectionStats,
  CreateCollectionPayload,
  MovieEntry,
  TmdbMovie,
  UpdateCollectionPayload,
} from "@/types/movie";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || "/api";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    cache: "no-store",
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const body = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | { message?: string }
    | null;

  if (!response.ok) {
    throw new Error(body?.message || `Request failed with status ${response.status}`);
  }

  if (body && "data" in body) {
    return body.data;
  }

  return body as T;
}

export const movieApi = {
  async searchMovies(
    query: string,
    filters?: { language?: string; year?: string; genre?: string; page?: number }
  ): Promise<TmdbMovie[]> {
    const qs = new URLSearchParams();
    if (query.trim()) qs.set("query", query.trim());
    if (filters?.page) qs.set("page", String(filters.page));
    if (filters?.language && filters.language !== "all") {
      qs.set("language", filters.language);
    }
    if (filters?.genre && filters.genre !== "all") {
      qs.set("genre", filters.genre);
    }
    if (filters?.year && filters.year !== "all") {
      qs.set("year", filters.year);
    }
    return requestJson<TmdbMovie[]>(`/movies/search?${qs.toString()}`);
  },

  async getMovieDetails(tmdbId: number): Promise<TmdbMovie | null> {
    return requestJson<TmdbMovie>(`/movies/${tmdbId}`);
  },

  async getCollection(params: CollectionQueryParams = {}): Promise<MovieEntry[]> {
    const qs = new URLSearchParams();
    if (params.status && params.status !== "all") qs.set("status", params.status);
    if (params.language && params.language !== "all") qs.set("language", params.language);
    if (params.genre && params.genre !== "all") qs.set("genre", params.genre);
    if (params.year && params.year !== "all") qs.set("year", params.year);
    if (params.favouritesOnly) qs.set("favouritesOnly", "true");
    if (params.search?.trim()) qs.set("search", params.search.trim());
    if (params.sort) qs.set("sort", params.sort);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return requestJson<MovieEntry[]>(`/collection?${qs.toString()}`);
  },

  async addToCollection(payload: CreateCollectionPayload): Promise<MovieEntry> {
    return requestJson<MovieEntry>("/collection", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async updateCollectionEntry(
    id: string,
    payload: UpdateCollectionPayload
  ): Promise<MovieEntry> {
    return requestJson<MovieEntry>(`/collection/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async removeFromCollection(id: string): Promise<void> {
    await requestJson<null>(`/collection/${id}`, { method: "DELETE" });
  },

  async getCollectionStats(): Promise<CollectionStats> {
    return requestJson<CollectionStats>("/collection/stats");
  },

  async getGenres(): Promise<string[]> {
    return requestJson<string[]>("/genres");
  },

  async updateMovieDetails(
    tmdbId: number,
    patch: Partial<TmdbMovie>
  ): Promise<TmdbMovie | null> {
    return requestJson<TmdbMovie>(`/movies/${tmdbId}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },
};
