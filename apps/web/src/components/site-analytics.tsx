"use client";

/**
 * Google Analytics 4 with a consent banner (UK GDPR / PECR).
 *
 * Nothing from Google loads until the visitor accepts. Accept and Decline carry
 * equal weight, and the choice is kept in localStorage. Any element can reopen
 * the banner with: window.dispatchEvent(new Event("site-cookie-settings")).
 *
 * Route changes are counted by GA4 enhanced measurement (history events).
 * The measurement ID comes from NEXT_PUBLIC_GA_ID, falling back to the ID passed
 * as a prop. It is a public identifier, not a secret.
 */

import Script from "next/script";
import { useEffect, useState } from "react";

const KEY = "site-analytics-consent";
export const COOKIE_SETTINGS_EVENT = "site-cookie-settings";

type Choice = "granted" | "denied";

function readChoice(): Choice | null {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

function writeChoice(v: Choice) {
  try {
    window.localStorage.setItem(KEY, v);
  } catch {
    /* storage unavailable: the choice still applies to this page view */
  }
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function SiteAnalytics({
  measurementId,
  privacyHref = "/privacy",
  siteName,
}: {
  measurementId?: string;
  privacyHref?: string;
  siteName: string;
}) {
  const id = (process.env.NEXT_PUBLIC_GA_ID || measurementId || "").trim();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const stored = readChoice();
    setChoice(stored);
    if (!stored) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(COOKIE_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, reopen);
  }, []);


  const decide = (v: Choice) => {
    writeChoice(v);
    setChoice(v);
    setOpen(false);
    if (v === "denied" && typeof window.gtag === "function") {
      window.gtag("consent", "update", { analytics_storage: "denied" });
    }
  };

  if (!id) return null;

  return (
    <>
      {choice === "granted" && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});gtag('config','${id}');`}
          </Script>
        </>
      )}
      {open && (
        <div
          role="region"
          aria-label="Cookie choices"
          style={{
            position: "fixed",
            left: 16,
            right: 16,
            bottom: 16,
            zIndex: 2147483000,
            maxWidth: 440,
            padding: "18px 20px",
            borderRadius: 12,
            background: "#111418",
            color: "#f4f5f7",
            boxShadow: "0 12px 40px rgba(0,0,0,0.35)",
            font: "14px/1.5 system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          }}
        >
          <p style={{ margin: "0 0 6px", fontWeight: 600, fontSize: 15 }}>
            Can we measure how {siteName} is used?
          </p>
          <p style={{ margin: "0 0 14px", opacity: 0.8 }}>
            With your permission we use Google Analytics cookies to see which
            pages are read. Nothing loads unless you accept. Read more in our{" "}
            <a href={privacyHref} style={{ color: "inherit", textDecoration: "underline" }}>
              privacy notice
            </a>
            .
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" onClick={() => decide("denied")} style={btn(false)}>
              Decline
            </button>
            <button type="button" onClick={() => decide("granted")} style={btn(true)}>
              Accept
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function btn(primary: boolean): React.CSSProperties {
  return {
    flex: 1,
    padding: "9px 14px",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.35)",
    background: primary ? "#f4f5f7" : "transparent",
    color: primary ? "#111418" : "#f4f5f7",
    font: "inherit",
    fontWeight: 600,
    cursor: "pointer",
  };
}
