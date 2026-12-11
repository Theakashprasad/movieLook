"use client";

import React, { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";

const emptySubscribe = () => () => {};

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted ? resolvedTheme === "dark" : true;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      className={`shonen-btn inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[10px] bg-[#fff8e8] text-sm font-black text-[#0a0f24] ${
        compact ? "w-[42px]" : "px-3.5"
      }`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[#ff7a1a]" />
      ) : (
        <Moon className="h-4 w-4 text-[#0a0f24]" />
      )}
      {!compact && <span>{isDark ? "Light" : "Dark"}</span>}
    </button>
  );
}
