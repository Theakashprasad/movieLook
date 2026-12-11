"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useCollection } from "@/components/providers/CollectionProvider";

const DESKTOP_LINKS = [
  { href: "/", label: "Home" },
  { href: "/collection", label: "Collection" },
  { href: "/watchlist", label: "Watchlist" },
];

export function Navbar() {
  const pathname = usePathname();
  const { stats, openAddModal } = useCollection();

  return (
    <header className="sticky top-0 z-40 border-b-[3px] border-[#0a0f24] bg-[var(--bg-canvas)]/92 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md">
      <div className="flex h-16 w-full items-center gap-2.5 px-3.5 sm:h-[74px] sm:gap-5 sm:px-6 lg:px-12">
        {/* Brand Logo */}
        <Link
          href="/"
          className="font-display shrink-0 text-[28px] tracking-wider text-[var(--text-primary)] transition hover:scale-[1.03] active:scale-95 sm:text-[34px]"
          style={{ textShadow: "3px 3px 0 #ff7a1a" }}
        >
          MovieLook
        </Link>

        {/* Desktop Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 md:flex"
        >
          {DESKTOP_LINKS.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);

            const label =
              link.href === "/watchlist" && stats.watchlistCount > 0
                ? `Watchlist (${stats.watchlistCount})`
                : link.label;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`border-b-4 py-1.5 text-sm font-black tracking-wide transition ${
                  isActive
                    ? "border-[#ff7a1a] text-[var(--text-primary)]"
                    : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex-1" />

        {/* Right Controls: Add Movie + Theme Toggle */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={openAddModal}
            aria-label="Add movie"
            className="shonen-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-[10px] bg-[#ff7a1a] px-3.5 text-sm font-black text-[#0a0f24] sm:px-4"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span className="hidden sm:inline">Add Movie</span>
            <span className="sm:hidden">Add</span>
          </button>

          <ThemeToggle compact />
        </div>
      </div>
    </header>
  );
}
