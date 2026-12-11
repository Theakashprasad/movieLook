import { NextResponse } from "next/server";
import { ApiHttpError } from "@/lib/server-collection";

export function okJson<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function errorJson(err: unknown, fallbackMessage = "Internal server error") {
  if (err instanceof ApiHttpError) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status }
    );
  }

  console.error("[API Error]", err);
  const message = err instanceof Error ? err.message : fallbackMessage;
  return NextResponse.json({ success: false, message }, { status: 500 });
}
