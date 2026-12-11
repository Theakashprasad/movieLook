import React from "react";
import type { WatchStatus } from "@/types/movie";
import { STATUS_CONFIG } from "@/lib/constants";

interface StatusBadgeProps {
  status: WatchStatus;
  size?: "sm" | "md";
}

const STYLE_MAP: Record<WatchStatus, string> = {
  watched: "bg-[#ffe14a] text-[#0a0f24]",
  watchlist: "bg-[#2d9bff] text-[#0a0f24]",
};

export function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center rounded-lg border-2 border-[#0a0f24] font-black tracking-tight shadow-[2px_2px_0_#0a0f24] ${
        STYLE_MAP[status]
      } ${size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"}`}
    >
      {cfg.label}
    </span>
  );
}
