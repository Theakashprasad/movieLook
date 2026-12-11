import type { NextRequest } from "next/server";
import { errorJson, okJson } from "@/lib/api-response";
import { serverSearchMovies } from "@/lib/server-collection";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const query = sp.get("query") ?? "";
    const language = sp.get("language") ?? "all";
    const year = sp.get("year") ?? "all";
    const genre = sp.get("genre") ?? "all";
    const pageRaw = Number(sp.get("page") ?? "1");
    const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;

    const movies = await serverSearchMovies(query, {
      language,
      year,
      genre,
      page,
    });
    return okJson(movies);
  } catch (err) {
    return errorJson(err, "Failed to search movies");
  }
}
