"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * 載入 public/images/game 圖檔；失敗則顯示 fallback（避免 Vercel 404 破圖）。
 */
export function GameArtImg({
  src,
  alt,
  className,
  imgClassName,
  fallback,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center overflow-hidden",
          className
        )}
        aria-hidden
      >
        {fallback ?? (
          <span className="h-full w-full rounded-md bg-white/10" />
        )}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center overflow-hidden",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className={cn("h-full w-full object-contain", imgClassName)}
        onError={() => setFailed(true)}
        draggable={false}
      />
    </span>
  );
}
