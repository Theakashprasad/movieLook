import type { Db } from "mongodb";
import { getReleaseYear } from "@/lib/constants";
import { getDb } from "@/lib/mongodb";
import { computeStatsFromEntries } from "@/lib/stats";
import {
  fetchTmdbMovieDetails,
  isTmdbConfigured,
  searchTmdbMovies,
} from "@/lib/tmdb";
import type {
  CollectionQueryParams,
  CollectionStats,
  CreateCollectionPayload,
  MovieEntry,
  TmdbMovie,
  UpdateCollectionPayload,
} from "@/types/movie";

interface MovieOverrideDoc {
  _id: string;
  tmdbId: number;
  patch: Partial<TmdbMovie>;
  updatedAt: string;
}

type StoredMovieEntry = Omit<MovieEntry, "_id"> & { _id: string };

declare global {
  var _movielookIndexesReady: boolean | undefined;
}

export class ApiHttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

async function ensureIndexes(db: Db): Promise<void> {
  if (globalThis._movielookIndexesReady) return;
  const entriesCol = db.collection<StoredMovieEntry>("collection_entries");
  await entriesCol.createIndex({ tmdbId: 1 }, { unique: true }).catch(() => {});
  globalThis._movielookIndexesReady = true;
}

async function getOverrideMap(db: Db): Promise<Map<number, Partial<TmdbMovie>>> {
  const docs = await db
    .collection<MovieOverrideDoc>("movie_overrides")
    .find({})
    .toArray();
  const map = new Map<number, Partial<TmdbMovie>>();
  for (const doc of docs) {
    map.set(doc.tmdbId, doc.patch);
  }
  return map;
}

function applyOverride(
  movie: TmdbMovie,
  overrides: Map<number, Partial<TmdbMovie>>
): TmdbMovie {
  const patch = overrides.get(movie.tmdbId);
  return patch ? { ...movie, ...patch, tmdbId: movie.tmdbId } : movie;
}

export async function serverSearchMovies(
  query: string,
  filters?: { language?: string; year?: string; genre?: string; page?: number }
): Promise<TmdbMovie[]> {
  if (!isTmdbConfigured()) {
    throw new ApiHttpError("TMDB API credentials are not configured.", 500);
  }

  const baseResults = await searchTmdbMovies(query, filters);

  const db = await getDb();
  await ensureIndexes(db);
  const overrides = await getOverrideMap(db);
  return baseResults.map((m) => applyOverride(m, overrides));
}

export async function serverFindMovie(tmdbId: number): Promise<TmdbMovie | null> {
  if (!Number.isFinite(tmdbId)) return null;

  const db = await getDb();
  await ensureIndexes(db);
  const overrides = await getOverrideMap(db);

  // 1. Saved entry in MongoDB collection
  const saved = await db
    .collection<StoredMovieEntry>("collection_entries")
    .findOne({ tmdbId });

  if (saved) {
    const fromSaved: TmdbMovie = {
      tmdbId: saved.tmdbId,
      title: saved.title,
      originalTitle: saved.originalTitle,
      posterPath: saved.posterPath ?? null,
      releaseDate: saved.releaseDate ?? "",
      originalLanguage: saved.originalLanguage ?? "en",
      overview: saved.overview ?? "No overview available.",
      genres: saved.genres ?? [],
      runtime: saved.runtime,
      voteAverage: saved.tmdbVoteAverage ?? 0,
      imdbId: saved.imdbId,
    };
    return applyOverride(fromSaved, overrides);
  }

  // 2. Live TMDB lookup
  if (isTmdbConfigured() && tmdbId > 0) {
    const tmdb = await fetchTmdbMovieDetails(tmdbId);
    if (tmdb) {
      return applyOverride(tmdb, overrides);
    }
  }

  return null;
}

export async function serverUpdateMovieMetadata(
  tmdbId: number,
  patch: Partial<TmdbMovie>
): Promise<TmdbMovie | null> {
  const current = await serverFindMovie(tmdbId);
  if (!current) return null;

  const sanitized: Partial<TmdbMovie> = {
    ...(patch.title !== undefined
      ? { title: patch.title.trim() || current.title }
      : {}),
    ...(patch.originalTitle !== undefined
      ? { originalTitle: patch.originalTitle.trim() || undefined }
      : {}),
    ...(patch.posterPath !== undefined ? { posterPath: patch.posterPath } : {}),
    ...(patch.releaseDate !== undefined ? { releaseDate: patch.releaseDate } : {}),
    ...(patch.originalLanguage !== undefined
      ? { originalLanguage: patch.originalLanguage }
      : {}),
    ...(patch.overview !== undefined ? { overview: patch.overview.trim() } : {}),
    ...(patch.genres !== undefined ? { genres: patch.genres } : {}),
    ...(patch.runtime !== undefined ? { runtime: patch.runtime } : {}),
  };

  const db = await getDb();
  await ensureIndexes(db);

  await db.collection<MovieOverrideDoc>("movie_overrides").updateOne(
    { _id: String(tmdbId) },
    {
      $set: {
        tmdbId,
        patch: sanitized,
        updatedAt: new Date().toISOString(),
      },
    },
    { upsert: true }
  );

  const entryUpdate: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };
  const unsetFields: Record<string, "" | 1> = {};

  if (sanitized.title !== undefined) entryUpdate.title = sanitized.title;
  if (sanitized.originalTitle !== undefined) {
    entryUpdate.originalTitle = sanitized.originalTitle;
  } else if ("originalTitle" in patch && !patch.originalTitle?.trim()) {
    unsetFields.originalTitle = "";
  }
  if (sanitized.posterPath !== undefined) entryUpdate.posterPath = sanitized.posterPath;
  if (sanitized.releaseDate !== undefined) entryUpdate.releaseDate = sanitized.releaseDate;
  if (sanitized.originalLanguage !== undefined) {
    entryUpdate.originalLanguage = sanitized.originalLanguage;
  }
  if (sanitized.overview !== undefined) entryUpdate.overview = sanitized.overview;
  if (sanitized.genres !== undefined) entryUpdate.genres = sanitized.genres;
  if (sanitized.runtime !== undefined) {
    entryUpdate.runtime = sanitized.runtime;
  } else if ("runtime" in patch && patch.runtime === undefined) {
    unsetFields.runtime = "";
  }

  await db.collection<StoredMovieEntry>("collection_entries").updateOne(
    { tmdbId },
    {
      $set: entryUpdate,
      ...(Object.keys(unsetFields).length > 0 ? { $unset: unsetFields } : {}),
    }
  );

  return { ...current, ...sanitized, tmdbId };
}

export async function serverQueryCollection(
  params: CollectionQueryParams = {}
): Promise<MovieEntry[]> {
  const db = await getDb();
  await ensureIndexes(db);

  let entries = await db
    .collection<StoredMovieEntry>("collection_entries")
    .find({})
    .toArray();

  if (params.status && params.status !== "all") {
    entries = entries.filter((e) => e.status === params.status);
  }

  if (params.language && params.language !== "all") {
    const lang = params.language.toLowerCase();
    entries = entries.filter((e) => (e.originalLanguage ?? "").toLowerCase() === lang);
  }

  if (params.genre && params.genre !== "all") {
    const g = params.genre.toLowerCase();
    entries = entries.filter((e) => e.genres.some((item) => item.toLowerCase() === g));
  }

  if (params.year && params.year !== "all") {
    entries = entries.filter((e) => getReleaseYear(e.releaseDate) === params.year);
  }

  if (params.favouritesOnly) {
    entries = entries.filter((e) => e.isFavourite);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    entries = entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.originalTitle?.toLowerCase().includes(q) ||
        e.review?.toLowerCase().includes(q) ||
        e.genres.some((g) => g.toLowerCase().includes(q))
    );
  }

  const sort = params.sort ?? "recent";
  entries.sort((a, b) => {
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

  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit;
    entries = entries.slice(start, start + params.limit);
  }

  return entries;
}

export async function serverAddEntry(
  payload: CreateCollectionPayload
): Promise<MovieEntry> {
  if (!Number.isFinite(payload.tmdbId)) {
    throw new ApiHttpError("Valid tmdbId is required.", 400);
  }

  if (
    payload.personalRating !== undefined &&
    (payload.personalRating < 0.5 || payload.personalRating > 10)
  ) {
    throw new ApiHttpError("Personal rating must be between 0.5 and 10.", 400);
  }

  const db = await getDb();
  await ensureIndexes(db);
  const entriesCol = db.collection<StoredMovieEntry>("collection_entries");

  const duplicate = await entriesCol.findOne({ tmdbId: payload.tmdbId });
  if (duplicate) {
    throw new ApiHttpError("This movie is already in your MovieLook collection.", 409);
  }

  let source = payload.movieSnapshot ?? null;

  if (isTmdbConfigured() && payload.tmdbId > 0 && (!source || !source.runtime || !source.imdbId)) {
    const enriched = await fetchTmdbMovieDetails(payload.tmdbId);
    if (enriched) {
      source = source
        ? {
            ...enriched,
            ...source,
            runtime: source.runtime ?? enriched.runtime,
            genres: source.genres?.length ? source.genres : enriched.genres,
            overview: source.overview || enriched.overview,
            posterPath: source.posterPath ?? enriched.posterPath,
            imdbId: source.imdbId ?? enriched.imdbId,
            voteAverage: source.voteAverage || enriched.voteAverage,
          }
        : enriched;
    }
  }

  if (!source) {
    throw new ApiHttpError("Movie metadata could not be found.", 404);
  }

  const now = new Date().toISOString();
  const isWatched = payload.status === "watched";
  const newEntry: StoredMovieEntry = {
    _id: `ml-${payload.tmdbId}-${Date.now()}`,
    tmdbId: source.tmdbId,
    title: source.title,
    ...(source.originalTitle ? { originalTitle: source.originalTitle } : {}),
    posterPath: source.posterPath ?? null,
    releaseDate: source.releaseDate,
    originalLanguage: source.originalLanguage,
    overview: source.overview,
    genres: source.genres ?? [],
    ...(source.runtime ? { runtime: source.runtime } : {}),
    tmdbVoteAverage: source.voteAverage ?? 0,
    ...(source.imdbId ? { imdbId: source.imdbId } : {}),
    ...(isWatched && payload.personalRating !== undefined
      ? { personalRating: payload.personalRating }
      : {}),
    status: payload.status === "watched" ? "watched" : "watchlist",
    isFavourite: isWatched ? Boolean(payload.isFavourite) : false,
    ...(isWatched && payload.review?.trim()
      ? { review: payload.review.trim() }
      : {}),
    ...(isWatched && payload.watchedAt !== undefined
      ? payload.watchedAt
        ? { watchedAt: payload.watchedAt }
        : {}
      : isWatched
        ? { watchedAt: now.slice(0, 10) }
        : {}),
    createdAt: now,
    updatedAt: now,
  };

  await entriesCol.insertOne(newEntry);
  return newEntry;
}

export async function serverUpdateEntry(
  id: string,
  payload: UpdateCollectionPayload
): Promise<MovieEntry> {
  const db = await getDb();
  await ensureIndexes(db);
  const entriesCol = db.collection<StoredMovieEntry>("collection_entries");

  const numericId = Number(id);
  const filter = Number.isFinite(numericId)
    ? { $or: [{ _id: id }, { tmdbId: numericId }] }
    : { _id: id };

  const current = await entriesCol.findOne(filter);
  if (!current) {
    throw new ApiHttpError("Movie entry not found in your collection.", 404);
  }

  if (
    payload.personalRating !== undefined &&
    payload.personalRating !== null &&
    (payload.personalRating < 0.5 || payload.personalRating > 10)
  ) {
    throw new ApiHttpError("Personal rating must be between 0.5 and 10.", 400);
  }

  const nextStatus = payload.status ?? current.status;
  const setFields: Record<string, unknown> = {
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  };
  const unsetFields: Record<string, "" | 1> = {};

  if (payload.personalRating === null) {
    unsetFields.personalRating = "";
  } else if (payload.personalRating !== undefined) {
    setFields.personalRating = payload.personalRating;
  }

  if (payload.isFavourite !== undefined) {
    setFields.isFavourite = payload.isFavourite;
  }

  if (payload.review !== undefined) {
    const trimmed = payload.review.trim();
    if (trimmed) {
      setFields.review = trimmed;
    } else {
      unsetFields.review = "";
    }
  }

  if (payload.watchedAt === null) {
    unsetFields.watchedAt = "";
  } else if (payload.watchedAt !== undefined) {
    setFields.watchedAt = payload.watchedAt;
  } else if (nextStatus === "watched" && !current.watchedAt) {
    setFields.watchedAt = new Date().toISOString().slice(0, 10);
  }

  if (payload.title !== undefined && payload.title.trim()) {
    setFields.title = payload.title.trim();
  }
  if (payload.originalTitle !== undefined) {
    const trimmed = payload.originalTitle.trim();
    if (trimmed) setFields.originalTitle = trimmed;
    else unsetFields.originalTitle = "";
  }
  if (payload.posterPath !== undefined) setFields.posterPath = payload.posterPath;
  if (payload.releaseDate !== undefined) setFields.releaseDate = payload.releaseDate;
  if (payload.originalLanguage !== undefined) {
    setFields.originalLanguage = payload.originalLanguage;
  }
  if (payload.overview !== undefined) setFields.overview = payload.overview.trim();
  if (payload.genres !== undefined) setFields.genres = payload.genres;
  if (payload.runtime === null) {
    unsetFields.runtime = "";
  } else if (payload.runtime !== undefined) {
    setFields.runtime = payload.runtime;
  }

  await entriesCol.updateOne(
    { _id: current._id },
    {
      $set: setFields,
      ...(Object.keys(unsetFields).length > 0 ? { $unset: unsetFields } : {}),
    }
  );

  const updated = await entriesCol.findOne({ _id: current._id });
  if (!updated) {
    throw new ApiHttpError("Failed to read updated entry.", 500);
  }
  return updated;
}

export async function serverRemoveEntry(id: string): Promise<void> {
  const db = await getDb();
  await ensureIndexes(db);
  const numericId = Number(id);
  const filter = Number.isFinite(numericId)
    ? { $or: [{ _id: id }, { tmdbId: numericId }] }
    : { _id: id };

  const res = await db.collection<StoredMovieEntry>("collection_entries").deleteOne(filter);
  if (res.deletedCount === 0) {
    throw new ApiHttpError("Movie entry not found.", 404);
  }
}

export async function serverGetCollectionStats(): Promise<CollectionStats> {
  const db = await getDb();
  await ensureIndexes(db);
  const entries = await db
    .collection<StoredMovieEntry>("collection_entries")
    .find({})
    .toArray();
  return computeStatsFromEntries(entries);
}
