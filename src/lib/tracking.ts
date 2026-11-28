import type { LandingEventType } from "@/lib/types";

const SESSION_KEY = "edrop_session_id";

export interface UtmParams {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
}

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  const existing = window.sessionStorage.getItem(SESSION_KEY);
  if (existing) return existing;

  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  window.sessionStorage.setItem(SESSION_KEY, id);
  return id;
}

export function getUtmParams(): UtmParams {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const utm: UtmParams = {};
  const mapping: [keyof UtmParams, string][] = [
    ["source", "utm_source"],
    ["medium", "utm_medium"],
    ["campaign", "utm_campaign"],
    ["content", "utm_content"],
    ["term", "utm_term"],
  ];

  for (const [key, param] of mapping) {
    const value = params.get(param);
    if (value) utm[key] = value.slice(0, 80);
  }

  return utm;
}

export function getDevice(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const width = window.innerWidth;
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

export function trackLandingEvent(input: {
  landingSlug: string;
  eventType: LandingEventType;
  sessionId: string;
  utm?: UtmParams;
  device?: "mobile" | "tablet" | "desktop";
}): void {
  if (typeof window === "undefined") return;

  const payload = JSON.stringify({
    landingSlug: input.landingSlug,
    eventType: input.eventType,
    sessionId: input.sessionId,
    path: window.location.pathname,
    referrer: document.referrer || undefined,
    utm: input.utm,
    device: input.device ?? getDevice(),
  });

  if ("sendBeacon" in navigator) {
    const blob = new Blob([payload], { type: "application/json" });
    navigator.sendBeacon("/api/track", blob);
    return;
  }

  void fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => undefined);
}
