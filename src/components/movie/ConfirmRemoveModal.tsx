"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Trash2, X } from "lucide-react";

interface ConfirmRemoveModalProps {
  open: boolean;
  movieTitle: string;
  isRemoving?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmRemoveModal({
  open,
  movieTitle,
  isRemoving = false,
  onCancel,
  onConfirm,
}: ConfirmRemoveModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isRemoving) onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isRemoving, onCancel]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-remove-title"
      aria-describedby="confirm-remove-desc"
      className="animate-fade-in fixed inset-0 z-[60] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => {
        if (!isRemoving) onCancel();
      }}
    >
      <div
        className="animate-sheet-modal pb-safe w-full max-w-md rounded-t-3xl border-[3px] border-[#0a0f24] bg-[var(--bg-surface)] p-5 shadow-[6px_6px_0_#0a0f24] sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--text-muted)]/40 sm:hidden"
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#0a0f24] bg-[#e8392b] text-white shadow-[3px_3px_0_#0a0f24]">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="confirm-remove-title"
                className="font-display text-2xl tracking-wide text-[var(--text-primary)]"
              >
                Remove from collection?
              </h2>
              <p
                id="confirm-remove-desc"
                className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]"
              >
                Are you sure you want to remove{" "}
                <strong className="text-[var(--text-primary)]">
                  &ldquo;{movieTitle}&rdquo;
                </strong>
                ? Your personal rating, status, and review notes will be deleted.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isRemoving}
            onClick={onCancel}
            aria-label="Close confirmation"
            className="shonen-btn-sm rounded-xl bg-[#fff8e8] p-1.5 text-[#0a0f24] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={isRemoving}
            onClick={onCancel}
            className="shonen-btn min-h-[44px] rounded-xl bg-[#fff8e8] px-4 text-sm font-black text-[#0a0f24] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isRemoving}
            onClick={onConfirm}
            className="shonen-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#e8392b] px-5 text-sm font-black text-white disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            <span>{isRemoving ? "Removing..." : "Yes, Remove"}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
