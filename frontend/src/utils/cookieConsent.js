export const COOKIE_CONSENT_KEY = 'opstop-cookie-consent';
export const COOKIE_PREFS_KEY = 'opstop-cookie-prefs';
export const COOKIE_PREFS_EVENT = 'opstop-cookie-prefs-changed';

export function readCookiePrefs() {
  try {
    const raw = localStorage.getItem(COOKIE_PREFS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function hasAnalyticsConsent() {
  const prefs = readCookiePrefs();
  return !!(prefs && prefs.analytics);
}

export function emitCookiePrefsChanged(prefs) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(COOKIE_PREFS_EVENT, { detail: prefs || readCookiePrefs() }));
}
