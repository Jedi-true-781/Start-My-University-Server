"use client";

import { useState } from "react";
import { cx } from "@/components/ui";

/** Cover art with a generated neon fallback when no image is available or it fails to load. */
export function GameCover({ src, title, className, aspect = "aspect-[460/215]" }: { src?: string | null; title: string; className?: string; aspect?: string }) {
  const [failed, setFailed] = useState(false);
  let h = 0;
  for (const c of title) h = (h * 33 + c.charCodeAt(0)) | 0;
  const hue = Math.abs(h) % 360;
  const showImg = src && !failed;
  return (
    <div className={cx("relative overflow-hidden bg-bg-2", aspect, className)}>
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={`${title} cover art`} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <div
          className="flex h-full w-full items-end p-3"
          style={{
            background: `radial-gradient(circle at 20% 20%, hsl(${hue} 85% 55% / 0.65), transparent 55%), radial-gradient(circle at 85% 80%, hsl(${(hue + 80) % 360} 85% 50% / 0.55), transparent 50%), linear-gradient(135deg, #0d0d16, #1a1a2a)`,
          }}
          role="img"
          aria-label={`${title} cover art`}
        >
          <span className="font-display text-sm font-bold leading-tight tracking-wider text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] line-clamp-2">{title}</span>
        </div>
      )}
    </div>
  );
}
