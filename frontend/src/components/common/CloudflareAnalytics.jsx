import { useEffect } from 'react';
import { COOKIE_PREFS_EVENT, hasAnalyticsConsent } from '@/utils/cookieConsent';

const SCRIPT_ID = 'cf-web-analytics';
const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

/** Public CF Web Analytics site token for opstop.org (safe in client HTML). */
const DEFAULT_TOKEN = '0736b50f4d6348c88d3751bbde698f83';

function resolveToken() {
  const fromEnv = import.meta.env.VITE_CF_WEB_ANALYTICS_TOKEN;
  if (fromEnv && String(fromEnv).trim()) return String(fromEnv).trim();
  return DEFAULT_TOKEN;
}

function removeBeacon() {
  const existing = document.getElementById(SCRIPT_ID);
  if (existing) existing.remove();
}

function injectBeacon(token) {
  if (!token || document.getElementById(SCRIPT_ID)) return;
  const script = document.createElement('script');
  script.id = SCRIPT_ID;
  script.defer = true;
  script.src = BEACON_SRC;
  script.setAttribute(
    'data-cf-beacon',
    JSON.stringify({
      token,
      spa: true,
    })
  );
  document.head.appendChild(script);
}

function syncBeacon() {
  const token = resolveToken();
  if (!token) {
    removeBeacon();
    return;
  }
  if (hasAnalyticsConsent()) {
    injectBeacon(token);
  } else {
    removeBeacon();
  }
}

/**
 * Loads Cloudflare Web Analytics only when the user consents to statistics cookies.
 * Uses SPA mode so React route changes count as page views.
 */
export default function CloudflareAnalytics() {
  useEffect(() => {
    syncBeacon();
    const onPrefs = () => syncBeacon();
    window.addEventListener(COOKIE_PREFS_EVENT, onPrefs);
    window.addEventListener('storage', onPrefs);
    return () => {
      window.removeEventListener(COOKIE_PREFS_EVENT, onPrefs);
      window.removeEventListener('storage', onPrefs);
    };
  }, []);

  return null;
}
