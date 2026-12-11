"use client";

import React from "react";
import { Minus, Plus, Star, X } from "lucide-react";

interface RatingInputProps {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
}

const QUICK_RATINGS = [5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10];

export function RatingInput({ value, onChange }: RatingInputProps) {
  const current = value ?? 0;

  const adjust = (delta: number) => {
    const base = value ?? 7;
    const next = Math.min(10, Math.max(0.5, Math.round((base + delta) * 2) / 2));
    onChange(next);
  };

  return (
    <div className="space-y-3 rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] p-3.5 text-[#0a0f24] shadow-[4px_4px_0_#0a0f24]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 fill-[#ff7a1a] text-[#0a0f24]" />
          <span className="text-sm font-black text-[#0a0f24]">
            Your Personal Rating
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-display text-xl tracking-wide text-[#c2410c]">
            {value !== undefined ? `${value.toFixed(1)} / 10` : "Unrated"}
          </span>
          {value !== undefined && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              aria-label="Clear rating"
              className="rounded-lg border-2 border-[#0a0f24] bg-white p-1 text-[#0a0f24] transition hover:bg-[#ffe14a]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Slider + Stepper Controls */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => adjust(-0.5)}
          aria-label="Decrease rating by 0.5"
          className="shonen-btn-sm flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#0a0f24]"
        >
          <Minus className="h-4 w-4" />
        </button>

        <input
          type="range"
          min={0.5}
          max={10}
          step={0.5}
          value={current || 0.5}
          aria-label="Personal rating slider from 0.5 to 10"
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="h-2.5 w-full cursor-pointer accent-[#ff7a1a]"
        />

        <button
          type="button"
          onClick={() => adjust(0.5)}
          aria-label="Increase rating by 0.5"
          className="shonen-btn-sm flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#0a0f24]"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Quick tap chips */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_RATINGS.map((score) => {
          const active = value === score;
          return (
            <button
              key={score}
              type="button"
              onClick={() => onChange(score)}
              className={`min-h-[34px] rounded-lg border-2 border-[#0a0f24] px-3 py-1 text-xs font-black transition active:scale-95 ${
                active
                  ? "bg-[#ff7a1a] text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]"
                  : "bg-white text-[#0a0f24] hover:bg-[#ffe14a]"
              }`}
            >
              {score}
            </button>
          );
        })}
      </div>
    </div>
  );
}
