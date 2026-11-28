"use client";

import { useEffect, useRef, useState } from "react";

import { LandingView } from "@/components/landing/landing-view";
import { getLandingBySlug } from "@/lib/api/landings";
import { getSessionId, getUtmParams, trackLandingEvent } from "@/lib/tracking";
import type { LandingWithProduct } from "@/lib/types";

const SLUG = "ejemplo";

export default function Page() {
  const [landing, setLanding] = useState<LandingWithProduct | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">(
    "loading",
  );
  const tracked = useRef(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus("loading");
    getLandingBySlug(SLUG)
      .then((data) => {
        if (!active) return;
        setLanding(data);
        setStatus(data ? "ready" : "missing");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [retry]);

  useEffect(() => {
    if (!landing || tracked.current) return;
    tracked.current = true;
    trackLandingEvent({
      landingSlug: SLUG,
      eventType: "page_view",
      sessionId: getSessionId(),
      utm: getUtmParams(),
    });
  }, [landing]);

  if (status === "loading") {
    return (
      <main
        aria-busy="true"
        className="min-h-screen bg-[#f6f5f2] p-6 md:p-16"
      >
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-2">
          <div className="h-80 animate-pulse rounded-xl bg-neutral-200" />
          <div className="h-[480px] animate-pulse rounded-xl bg-neutral-200" />
        </div>
      </main>
    );
  }

  if (status !== "ready" || !landing) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f6f5f2] p-8 text-center text-neutral-900">
        <div>
          <h1 className="text-3xl font-semibold">
            {status === "error"
              ? "No pudimos cargar la página"
              : "Producto no disponible"}
          </h1>
          <p className="mt-4">
            {status === "error"
              ? "Intenta nuevamente."
              : "Gracias por tu interés."}
          </p>
          {status === "error" ? (
            <button
              className="mt-6 rounded-full bg-black px-8 py-3 text-white"
              onClick={() => setRetry((value) => value + 1)}
            >
              Reintentar
            </button>
          ) : null}
        </div>
      </main>
    );
  }

  return <LandingView landing={landing} />;
}