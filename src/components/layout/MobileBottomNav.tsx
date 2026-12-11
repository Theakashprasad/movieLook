"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Home, Library } from "lucide-react";
import { useCollection } from "@/components/providers/CollectionProvider";

const MOBILE_TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/collection", label: "Collection", icon: Library },
  { href: "/watchlist", label: "Watchlist", icon: Bookmark },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { stats } = useCollection();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-[#0a0f24] bg-[var(--bg-canvas)]/95 backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-3">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-black transition active:scale-95 ${
                isActive
                  ? "text-[#ff7a1a]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <div className="relative">
                <Icon
                  className={`h-5 w-5 transition-transform duration-200 ${
                    isActive ? "scale-110 stroke-[2.6]" : ""
                  }`}
                />
                {tab.href === "/watchlist" && stats.watchlistCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-[#0a0f24] bg-[#ffe14a] px-1 text-[9px] font-black text-[#0a0f24]">
                    {stats.watchlistCount}
                  </span>
                )}
              </div>
              <span>{tab.label}</span>
              <span
                className={`absolute top-0 h-1 rounded-b-full bg-[#ff7a1a] transition-all duration-200 ${
                  isActive ? "w-12 opacity-100" : "w-0 opacity-0"
                }`}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
