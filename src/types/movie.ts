export type WatchStatus = "watchlist" | "watched";

export interface TmdbMovie {
  tmdbId: number;
  title: string;
  originalTitle?: string;
  posterPath: string | null;
  backdropPath?: string | null;
  releaseDate: string;
  originalLanguage: string;
  overview: string;
  genres: string[];
  runtime?: number;
  voteAverage: number;
  popularity?: number;
  imdbId?: string;
}

export interface MovieEntry {
  _id: string;
  tmdbId: number;
  title: string;
  originalTitle?: string;
  posterPath?: string | null;
  releaseDate?: string;
  originalLanguage?: string;
  overview?: string;
  genres: string[];
  runtime?: number;
  tmdbVoteAverage?: number;
  imdbId?: string;
  personalRating?: number;
  status: WatchStatus;
  isFavourite: boolean;
  review?: string;
  watchedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCollectionPayload {
  tmdbId: number;
  personalRating?: number;
  status: WatchStatus;
  isFavourite?: boolean;
  review?: string;
  watchedAt?: string;
  /** Optional snapshot fields used in standalone frontend mode */
  movieSnapshot?: TmdbMovie;
}

export interface UpdateCollectionPayload {
  personalRating?: number | null;
  status?: WatchStatus;
  isFavourite?: boolean;
  review?: string;
  watchedAt?: string | null;
  title?: string;
  originalTitle?: string;
  posterPath?: string | null;
  releaseDate?: string;
  originalLanguage?: string;
  overview?: string;
  genres?: string[];
  runtime?: number | null;
}

export interface CollectionQueryParams {
  status?: WatchStatus | "all";
  language?: string;
  genre?: string;
  year?: string;
  favouritesOnly?: boolean;
  search?: string;
  sort?:
    | "recent"
    | "rating_desc"
    | "rating_asc"
    | "title_asc"
    | "year_desc"
    | "watched_desc";
  page?: number;
  limit?: number;
}

export interface CollectionStats {
  totalSaved: number;
  watchedCount: number;
  watchlistCount: number;
  favouritesCount: number;
  ratedCount: number;
  averageRating: number | null;
  favouriteGenre: string | null;
  totalHoursWatched: number;
  genreBreakdown: Array<{ genre: string; count: number }>;
  languageBreakdown: Array<{ language: string; label: string; count: number }>;
  topRatedMovies: MovieEntry[];
  recentlyAdded: MovieEntry[];
  ratingDistribution: Array<{ bucket: string; count: number }>;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
