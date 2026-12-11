import { errorJson, okJson } from "@/lib/api-response";
import { serverGetCollectionStats } from "@/lib/server-collection";

export async function GET() {
  try {
    const stats = await serverGetCollectionStats();
    return okJson(stats);
  } catch (err) {
    return errorJson(err, "Failed to compute collection statistics");
  }
}
