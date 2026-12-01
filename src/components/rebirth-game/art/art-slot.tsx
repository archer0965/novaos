"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * 優先載入本地 2D 圖檔；失敗則顯示 SVG fallback。
 * 之後只要把圖丟進 public/images/rebirth-game/... 即可替換。
 */
export function ArtSlot({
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
  fallback: ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={cn("relative h-full w-full", className)} aria-hidden>
        {fallback}
      </div>
    );
  }

  return (
    <div className={cn("relative h-full w-full", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className={cn("h-full w-full object-contain", imgClassName)}
        onError={() => setFailed(true)}
        draggable={false}
      />
    </div>
  );
}
