"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { QuickAddModal } from "@/components/movie/QuickAddModal";
import { movieApi } from "@/lib/api-client";
import { EMPTY_COLLECTION_STATS } from "@/lib/stats";
import type {
  CollectionStats,
  CreateCollectionPayload,
  MovieEntry,
  UpdateCollectionPayload,
} from "@/types/movie";

interface ToastMessage {
  id: number;
  type: "success" | "error" | "info";
  text: string;
}

interface CollectionContextValue {
  entries: MovieEntry[];
  stats: CollectionStats;
  isLoading: boolean;
  error: string | null;
  getEntryByTmdbId: (tmdbId: number) => MovieEntry | undefined;
  addMovie: (payload: CreateCollectionPayload) => Promise<MovieEntry>;
  updateMovie: (id: string, payload: UpdateCollectionPayload) => Promise<MovieEntry>;
  removeMovie: (id: string, title?: string) => Promise<void>;
  refreshCollection: () => Promise<void>;
  showToast: (text: string, type?: "success" | "error" | "info") => void;
  openAddModal: () => void;
}

const CollectionContext = createContext<CollectionContextValue | undefined>(undefined);

export function CollectionProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<MovieEntry[]>([]);
  const [stats, setStats] = useState<CollectionStats>(EMPTY_COLLECTION_STATS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const openAddModal = useCallback(() => setIsAddModalOpen(true), []);

  const showToast = useCallback(
    (text: string, type: "success" | "error" | "info" = "success") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-2), { id, type, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const refreshCollection = useCallback(async () => {
    try {
      setError(null);
      const [list, nextStats] = await Promise.all([
        movieApi.getCollection({ sort: "recent" }),
        movieApi.getCollectionStats(),
      ]);
      setEntries(list);
      setStats(nextStats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load collection");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      movieApi.getCollection({ sort: "recent" }),
      movieApi.getCollectionStats(),
    ])
      .then(([list, nextStats]) => {
        if (!active) return;
        setEntries(list);
        setStats(nextStats);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load collection");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const getEntryByTmdbId = useCallback(
    (tmdbId: number) => entries.find((e) => e.tmdbId === tmdbId),
    [entries]
  );

  const addMovie = useCallback(
    async (payload: CreateCollectionPayload) => {
      try {
        const created = await movieApi.addToCollection(payload);
        await refreshCollection();
        showToast(`Saved "${created.title}" to your collection`);
        return created;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not add movie";
        showToast(msg, "error");
        throw err;
      }
    },
    [refreshCollection, showToast]
  );

  const updateMovie = useCallback(
    async (id: string, payload: UpdateCollectionPayload) => {
      try {
        const updated = await movieApi.updateCollectionEntry(id, payload);
        await refreshCollection();
        showToast(`Updated "${updated.title}"`);
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not update movie";
        showToast(msg, "error");
        throw err;
      }
    },
    [refreshCollection, showToast]
  );

  const removeMovie = useCallback(
    async (id: string, title?: string) => {
      try {
        await movieApi.removeFromCollection(id);
        await refreshCollection();
        showToast(title ? `Removed "${title}"` : "Removed from collection", "info");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not remove movie";
        showToast(msg, "error");
        throw err;
      }
    },
    [refreshCollection, showToast]
  );

  return (
    <CollectionContext.Provider
      value={{
        entries,
        stats,
        isLoading,
        error,
        getEntryByTmdbId,
        addMovie,
        updateMovie,
        removeMovie,
        refreshCollection,
        showToast,
        openAddModal,
      }}
    >
      {children}

      <QuickAddModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />

      {/* Accessible Shonen toast stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 right-4 left-4 z-50 flex flex-col items-end gap-2 md:bottom-6 md:left-auto"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`animate-toast-in pointer-events-auto flex w-full max-w-sm items-center justify-between gap-3 rounded-xl border-[3px] border-[#0a0f24] px-4 py-3 text-sm font-black shadow-[4px_4px_0_#0a0f24] transition-all ${
              toast.type === "error"
                ? "bg-[#e8392b] text-white"
                : toast.type === "info"
                  ? "bg-[#2d9bff] text-[#0a0f24]"
                  : "bg-[#ffe14a] text-[#0a0f24]"
            }`}
          >
            <span className="flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[#0a0f24] ${
                  toast.type === "error"
                    ? "bg-[#fff8e8]"
                    : toast.type === "info"
                      ? "bg-[#fff8e8]"
                      : "bg-[#ff7a1a]"
                }`}
              />
              {toast.text}
            </span>
          </div>
        ))}
      </div>
    </CollectionContext.Provider>
  );
}

export function useCollection() {
  const ctx = useContext(CollectionContext);
  if (!ctx) {
    throw new Error("useCollection must be used inside CollectionProvider");
  }
  return ctx;
}
