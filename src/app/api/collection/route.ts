import type { NextRequest } from "next/server";
import { errorJson, okJson } from "@/lib/api-response";
import { serverAddEntry, serverQueryCollection } from "@/lib/server-collection";
import type { CollectionQueryParams, CreateCollectionPayload, WatchStatus } from "@/types/movie";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const sortParam = sp.get("sort") as CollectionQueryParams["sort"] | null;
    const statusParam = sp.get("status") as WatchStatus | "all" | null;
    const pageRaw = Number(sp.get("page"));
    const limitRaw = Number(sp.get("limit"));

    const entries = await serverQueryCollection({
      status: statusParam ?? "all",
      language: sp.get("language") ?? "all",
      genre: sp.get("genre") ?? "all",
      year: sp.get("year") ?? "all",
      favouritesOnly: sp.get("favouritesOnly") === "true",
      search: sp.get("search") ?? "",
      sort: sortParam ?? "recent",
      page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : undefined,
      limit: Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : undefined,
    });
    return okJson(entries);
  } catch (err) {
    return errorJson(err, "Failed to load collection");
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CreateCollectionPayload;
    const created = await serverAddEntry(body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err, "Failed to add movie to collection");
  }
}
