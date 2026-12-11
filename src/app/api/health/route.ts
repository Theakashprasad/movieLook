import { okJson, errorJson } from "@/lib/api-response";
import { getDb } from "@/lib/mongodb";
import { isTmdbConfigured } from "@/lib/tmdb";

export async function GET() {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return okJson({
      status: "ok",
      database: db.databaseName,
      tmdbConfigured: isTmdbConfigured(),
    });
  } catch (err) {
    return errorJson(err, "Database connection failed");
  }
}
