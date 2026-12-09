"use client";

import { useEffect, useRef } from "react";
import type { ProductVideo as Video } from "@/lib/types";

function posterFor(source: string): string | undefined {
  try {
    const url = new URL(source);
    if (url.hostname !== "res.cloudinary.com" || !url.pathname.includes("/video/upload/")) return undefined;
    url.pathname = url.pathname
      .replace("/video/upload/", "/video/upload/so_0,f_jpg,q_auto,w_540/")
      .replace(/\.[^/.]+$/, ".jpg");
    return url.toString();
  } catch {
    return undefined;
  }
}

export function ProductVideo({ video, index }: { video: Video; index: number }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function syncPlayback() {
      if (!element) return;
      element.autoplay = !motion.matches;
      if (motion.matches) element.pause();
      else void element.play().catch(() => {
        // The poster stays visible when browser settings block autoplay.
      });
    }
    syncPlayback();
    motion.addEventListener("change", syncPlayback);
    return () => motion.removeEventListener("change", syncPlayback);
  }, [video.url]);

  return <video ref={ref} src={video.url} poster={posterFor(video.url)}
    controls playsInline muted loop preload="auto"
    aria-label={video.alt || `Demostración de Kojic S10 ${index + 1}`} />;
}
