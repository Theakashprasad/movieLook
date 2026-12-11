"use client";

import React, { useState } from "react";
import Image from "next/image";
import { getPosterUrl, POSTER_PLACEHOLDER, type TmdbPosterSize } from "@/lib/image-url";

interface MoviePosterProps {
  posterPath?: string | null;
  title: string;
  size?: TmdbPosterSize;
  className?: string;
}

function getTitleHue(title: string): number {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash * 31 + title.charCodeAt(i)) % 360;
  }
  return Math.abs(hash);
}

export function MoviePoster({
  posterPath,
  title,
  size = "w500",
  className = "",
}: MoviePosterProps) {
  const [failed, setFailed] = useState(false);
  const trimmed = posterPath?.trim() ?? "";
  const hasPosterPhoto = Boolean(trimmed) && !trimmed.startsWith("/images/");
  const showPhoto = hasPosterPhoto && !failed;
  const src = showPhoto ? getPosterUrl(posterPath, size) : POSTER_PLACEHOLDER;

  const hue = getTitleHue(title);
  const hue2 = (hue + 40) % 360;

  return (
    <div
      style={
        showPhoto
          ? undefined
          : {
              background: `linear-gradient(165deg, hsl(${hue} 78% 48%), hsl(${hue2} 68% 20%))`,
            }
      }
      className={`relative flex aspect-[2/3] w-full items-end justify-center overflow-hidden rounded-[11px] text-center text-white ${className}`}
    >
      {showPhoto ? (
        <Image
          src={src}
          alt={`${title} poster`}
          fill
          unoptimized
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
          onError={() => setFailed(true)}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      ) : (
        <>
          <div
            aria-hidden="true"
            className="shonen-poster-rays pointer-events-none absolute inset-0"
          />
          <div
            aria-hidden="true"
            className="shonen-poster-emblem pointer-events-none absolute left-1/2 top-[38%] h-12 w-12 -translate-x-1/2 -translate-y-1/2 sm:h-16 sm:w-16"
          />
          <span
            className="font-display relative z-10 line-clamp-2 px-2 pb-2.5 text-base leading-[1.08] tracking-[0.04em] text-white sm:pb-3.5 sm:text-xl"
            style={{ textShadow: "2px 2px 0 #0a0f24" }}
          >
            {title}
          </span>
        </>
      )}
    </div>
  );
}
