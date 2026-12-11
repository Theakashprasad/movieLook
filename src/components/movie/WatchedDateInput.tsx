"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";

interface WatchedDateInputProps {
  value: string;
  onChange: (value: string) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function formatIso(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatReadableDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return "";
  const shortMonth = MONTHS[parsed.month].slice(0, 3);
  return `${shortMonth} ${parsed.day}, ${parsed.year}`;
}

export function WatchedDateInput({ value, onChange }: WatchedDateInputProps) {
  const id = useId();
  const todayIso = getTodayIso();
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-xs font-black uppercase tracking-wider text-[var(--text-muted)]"
        >
          Date Watched
        </label>
        <div className="flex items-center gap-1.5">
          {value !== todayIso && (
            <button
              type="button"
              onClick={() => onChange(todayIso)}
              className="rounded-md border-2 border-[#0a0f24] bg-[#ffe14a] px-2 py-0.5 text-[10px] font-black text-[#0a0f24] transition hover:brightness-95 active:scale-95"
            >
              Today
            </button>
          )}
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              aria-label="Clear watched date"
              className="inline-flex items-center gap-0.5 rounded-md border-2 border-[#0a0f24] bg-[#fff8e8] px-1.5 py-0.5 text-[10px] font-black text-[#0a0f24] transition hover:bg-[#ffe14a] active:scale-95"
            >
              <X className="h-3 w-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      <button
        id={id}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border-[3px] border-[#0a0f24] bg-[#fff8e8] pl-3.5 pr-1.5 text-left text-base font-black text-[#0a0f24] shadow-[3px_3px_0_#0a0f24] transition hover:border-[#ff7a1a] active:translate-x-[1px] active:translate-y-[1px] sm:text-sm"
      >
        <span className={value ? "text-[#0a0f24]" : "text-[#5a4a2a]/75"}>
          {value ? formatReadableDate(value) : "Select watched date"}
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#0a0f24] bg-[#ffe14a] text-[#0a0f24]">
          <Calendar className="h-4 w-4" />
        </span>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <CustomCalendarDialog
              value={value}
              todayIso={todayIso}
              onSelect={(iso) => {
                onChange(iso);
                setOpen(false);
              }}
              onClear={() => {
                onChange("");
                setOpen(false);
              }}
              onClose={() => setOpen(false)}
            />,
            document.body
          )
        : null}
    </div>
  );
}

function CustomCalendarDialog({
  value,
  todayIso,
  onSelect,
  onClear,
  onClose,
}: {
  value: string;
  todayIso: string;
  onSelect: (iso: string) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const initial = parseIsoDate(value) ?? parseIsoDate(todayIso)!;
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const currentYear = new Date().getFullYear();
  const yearOptions = useMemo(() => {
    const maxYear = Math.max(currentYear + 1, viewYear);
    const minYear = Math.min(1950, viewYear);
    const list: number[] = [];
    for (let y = maxYear; y >= minYear; y--) {
      list.push(y);
    }
    return list;
  }, [currentYear, viewYear]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    const prevMonthIndex = viewMonth === 0 ? 11 : viewMonth - 1;
    const daysInPrevMonth = new Date(prevMonthYear, prevMonthIndex + 1, 0).getDate();

    const nextMonthYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    const nextMonthIndex = viewMonth === 11 ? 0 : viewMonth + 1;

    const cells: Array<{
      iso: string;
      day: number;
      inCurrentMonth: boolean;
    }> = [];

    // Leading days from previous month
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      cells.push({
        iso: formatIso(prevMonthYear, prevMonthIndex, d),
        day: d,
        inCurrentMonth: false,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: formatIso(viewYear, viewMonth, d),
        day: d,
        inCurrentMonth: true,
      });
    }

    // Trailing days to complete 6 rows (42 cells) or last week
    const totalCells = Math.ceil(cells.length / 7) * 7;
    for (let d = 1; cells.length < totalCells; d++) {
      cells.push({
        iso: formatIso(nextMonthYear, nextMonthIndex, d),
        day: d,
        inCurrentMonth: false,
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose date watched"
      className="animate-fade-in fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-modal pb-safe w-full max-w-sm rounded-t-3xl border-[3px] border-[#0a0f24] bg-[var(--bg-surface)] p-4 shadow-[6px_6px_0_#0a0f24] sm:rounded-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--text-muted)]/40 sm:hidden"
        />

        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-[#0a0f24] pb-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#ff7a1a] dark:text-[#ffe14a]">
              MovieLook Calendar
            </p>
            <h3 className="font-display text-2xl tracking-wide text-[var(--text-primary)]">
              Date Watched
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calendar"
            className="shonen-btn-sm flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff8e8] text-[#0a0f24]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Month / Year Controls */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="shonen-btn-sm flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff8e8] text-[#0a0f24]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex flex-1 items-center justify-center gap-1.5">
            <select
              aria-label="Select month"
              value={viewMonth}
              onChange={(e) => setViewMonth(Number(e.target.value))}
              className="h-10 min-w-0 flex-1 rounded-xl border-2 border-[#0a0f24] bg-[#fff8e8] px-2 text-xs font-black text-[#0a0f24] shadow-[2px_2px_0_#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
            >
              {MONTHS.map((label, idx) => (
                <option key={label} value={idx}>
                  {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Select year"
              value={viewYear}
              onChange={(e) => setViewYear(Number(e.target.value))}
              className="h-10 w-[82px] shrink-0 rounded-xl border-2 border-[#0a0f24] bg-[#fff8e8] px-2 text-xs font-black text-[#0a0f24] shadow-[2px_2px_0_#0a0f24] focus:border-[#ff7a1a] focus:outline-none sm:text-sm"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="shonen-btn-sm flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff8e8] text-[#0a0f24]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((day) => (
            <span
              key={day}
              className="py-1 text-[11px] font-black uppercase tracking-wider text-[var(--text-muted)]"
            >
              {day}
            </span>
          ))}
        </div>

        {/* Day Grid */}
        <div className="shonen-panel grid grid-cols-7 gap-1 rounded-2xl p-2">
          {calendarCells.map((cell) => {
            const isSelected = value === cell.iso;
            const isToday = todayIso === cell.iso;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => onSelect(cell.iso)}
                aria-label={cell.iso}
                aria-pressed={isSelected}
                className={`flex h-10 items-center justify-center rounded-xl text-sm font-black transition active:scale-90 ${
                  isSelected
                    ? "border-2 border-[#0a0f24] bg-[#ff7a1a] text-[#0a0f24] shadow-[2px_2px_0_#0a0f24]"
                    : isToday
                      ? "border-2 border-[#0a0f24] bg-[#ffe14a] text-[#0a0f24]"
                      : cell.inCurrentMonth
                        ? "text-[#0a0f24] hover:bg-[#ffebc7]"
                        : "text-[#5a4a2a]/40 hover:bg-[#ffebc7]/50"
                }`}
              >
                {cell.day}
              </button>
            );
          })}
        </div>

        {/* Quick Footer Actions */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClear}
            className="shonen-btn-sm min-h-[42px] rounded-xl bg-[#fff8e8] px-3.5 text-xs font-black text-[#0a0f24]"
          >
            Clear
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelect(todayIso)}
              className="shonen-btn-sm min-h-[42px] rounded-xl bg-[#ffe14a] px-4 text-xs font-black text-[#0a0f24]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={onClose}
              className="shonen-btn-sm min-h-[42px] rounded-xl bg-[#2d9bff] px-4 text-xs font-black text-[#0a0f24]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
