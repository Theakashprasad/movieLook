import type { NextRequest } from "next/server";
import { errorJson, okJson } from "@/lib/api-response";
import {
  ApiHttpError,
  serverFindMovie,
  serverUpdateMovieMetadata,
} from "@/lib/server-collection";
import type { TmdbMovie } from "@/types/movie";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ tmdbId: string }> }
) {
  try {
    const { tmdbId: tmdbIdParam } = await context.params;
    const tmdbId = Number(tmdbIdParam);
    if (!Number.isFinite(tmdbId)) {
      throw new ApiHttpError("Invalid movie ID", 400);
    }

    const movie = await serverFindMovie(tmdbId);
    if (!movie) {
      throw new ApiHttpError("Movie not found", 404);
    }
    return okJson(movie);
  } catch (err) {
    return errorJson(err, "Failed to fetch movie details");
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ tmdbId: string }> }
) {
  try {
    const { tmdbId: tmdbIdParam } = await context.params;
    const tmdbId = Number(tmdbIdParam);
    if (!Number.isFinite(tmdbId)) {
      throw new ApiHttpError("Invalid movie ID", 400);
    }

    const body = (await req.json()) as Partial<TmdbMovie>;
    const updated = await serverUpdateMovieMetadata(tmdbId, body);
    if (!updated) {
      throw new ApiHttpError("Movie not found", 404);
    }
    return okJson(updated);
  } catch (err) {
    return errorJson(err, "Failed to update movie details");
  }
}
