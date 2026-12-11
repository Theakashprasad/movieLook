"use client";

import React from "react";
import { Search, X } from "lucide-react";

interface MovieSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export function MovieSearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = "Search by title, language or genre",
  autoFocus = false,
}: MovieSearchBarProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      role="search"
      className="relative flex w-full items-center"
    >
      <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[#5a4a2a]" />
      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search movies"
        className="h-12 w-full rounded-[10px] border-[3px] border-[#0a0f24] bg-[#fff8e8] pl-11 pr-10 text-base font-bold text-[#0a0f24] shadow-[4px_4px_0_#0a0f24] placeholder:text-[#5a4a2a]/70 transition focus:border-[#ff7a1a] focus:outline-none sm:h-[46px] sm:text-sm"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 rounded-lg p-1.5 text-[#5a4a2a] transition hover:bg-[#ffebc7] hover:text-[#0a0f24]"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </form>
  );
}
