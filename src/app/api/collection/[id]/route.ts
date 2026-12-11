import type { NextRequest } from "next/server";
import { errorJson, okJson } from "@/lib/api-response";
import { serverRemoveEntry, serverUpdateEntry } from "@/lib/server-collection";
import type { UpdateCollectionPayload } from "@/types/movie";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as UpdateCollectionPayload;
    const updated = await serverUpdateEntry(id, body);
    return okJson(updated);
  } catch (err) {
    return errorJson(err, "Failed to update movie entry");
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await serverRemoveEntry(id);
    return okJson(null);
  } catch (err) {
    return errorJson(err, "Failed to remove movie entry");
  }
}
