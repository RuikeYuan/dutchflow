import { track } from "@vercel/analytics";

type EventProps = Record<string, string | number | boolean | null | undefined>;

const attributionStorageKey = "dutch-frequency-app-attribution";

type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  referrer?: string;
};

export function captureAttribution() {
  if (typeof window === "undefined") return;

  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get("utm_source")?.trim() || undefined;
    const utmMedium = params.get("utm_medium")?.trim() || undefined;
    const utmCampaign = params.get("utm_campaign")?.trim() || undefined;

    let referrerHost: string | undefined;
    if (document.referrer) {
      try {
        const refUrl = new URL(document.referrer);
        if (refUrl.host && refUrl.host !== window.location.host) {
          referrerHost = refUrl.host;
        }
      } catch {
        // Ignore malformed referrer.
      }
    }

    if (!utmSource && !utmMedium && !utmCampaign && !referrerHost) return;

    const existing = getAttribution();
    const merged: Attribution = {
      utm_source: utmSource ?? existing.utm_source,
      utm_medium: utmMedium ?? existing.utm_medium,
      utm_campaign: utmCampaign ?? existing.utm_campaign,
      referrer: referrerHost ?? existing.referrer
    };
    sessionStorage.setItem(attributionStorageKey, JSON.stringify(merged));
  } catch {
    // Storage unavailable; skip attribution capture.
  }
}

export function getAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(attributionStorageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Attribution) : {};
  } catch {
    return {};
  }
}

export function trackEvent(name: string, props: EventProps = {}) {
  try {
    const attribution = getAttribution();
    const clean: Record<string, string | number | boolean> = {};

    for (const [key, value] of Object.entries({ ...attribution, ...props })) {
      if (value !== undefined && value !== null && value !== "") {
        clean[key] = value;
      }
    }

    track(name, clean);
  } catch {
    // Analytics is best-effort and must never interrupt app flow.
  }
}
