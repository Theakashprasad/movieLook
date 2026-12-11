import { okJson } from "@/lib/api-response";
import { GENRE_OPTIONS } from "@/lib/constants";

export async function GET() {
  return okJson(GENRE_OPTIONS);
}
