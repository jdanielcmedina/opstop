import { useCallback, useEffect, useRef, useState } from 'react';

const POLL_MS = 60_000;
const STORAGE_KEY = 'opstop_app_version';
const APPLIED_KEY = 'opstop_app_version_applied';

function currentBuildVersion() {
  return String(import.meta.env.VITE_APP_VERSION || import.meta.env.VITE_BUILD_ID || 'dev');
}

async function fetchRemoteVersion() {
  const bust = Date.now();
  const urls = [`/api/version?t=${bust}`, `/version.json?t=${bust}`];
  let lastErr;
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
      });
      if (!res.ok) throw new Error(`version ${res.status}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('version unavailable');
}

async function hardResetCaches() {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch (_) { /* ignore */ }
  try {
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch (_) { /* ignore */ }
}

export function useForceUpdate() {
  const [update, setUpdate] = useState(null); // { version, force, message }
  const [applying, setApplying] = useState(false);
  const checking = useRef(false);
  const appliedOnce = useRef(false);
  const localVersion = currentBuildVersion();

  const applyUpdate = useCallback(async () => {
    if (applying || appliedOnce.current) return;
    appliedOnce.current = true;
    setApplying(true);
    try {
      const target = update?.version || String(Date.now());
      localStorage.setItem(STORAGE_KEY, target);
      sessionStorage.setItem(APPLIED_KEY, target);
      await hardResetCaches();
      const next = new URL(window.location.href);
      next.searchParams.set('_v', target);
      window.location.replace(next.toString());
    } catch (err) {
      console.error('Force update failed', err);
      appliedOnce.current = false;
      setApplying(false);
      window.location.reload();
    }
  }, [applying, update]);

  const check = useCallback(async () => {
    if (checking.current) return;
    checking.current = true;
    try {
      const remote = await fetchRemoteVersion();
      const remoteVersion = String(remote.version || remote.build || '');
      if (!remoteVersion) return;

      const stored = localStorage.getItem(STORAGE_KEY);
      const justApplied = sessionStorage.getItem(APPLIED_KEY);

      // Already running this build, or we just applied this remote version — stop looping.
      if (
        remoteVersion === localVersion ||
        stored === remoteVersion ||
        justApplied === remoteVersion
      ) {
        localStorage.setItem(STORAGE_KEY, remoteVersion);
        if (justApplied === remoteVersion) {
          sessionStorage.removeItem(APPLIED_KEY);
        }
        setUpdate(null);
        return;
      }

      const force = remote.force === true; // only force when explicitly true
      setUpdate({
        version: remoteVersion,
        force,
        message: remote.message || 'Nova versão disponível. Atualiza para continuar.',
        minVersion: remote.minVersion || null,
      });
    } catch (_) {
      // Offline / first boot — ignore
    } finally {
      checking.current = false;
    }
  }, [localVersion]);

  useEffect(() => {
    check();
    const id = setInterval(check, POLL_MS);
    const onFocus = () => check();
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);

    let swHandler = null;
    if ('serviceWorker' in navigator) {
      swHandler = () => check();
      navigator.serviceWorker.addEventListener('controllerchange', swHandler);
    }

    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      if (swHandler) {
        navigator.serviceWorker.removeEventListener('controllerchange', swHandler);
      }
    };
  }, [check]);

  // Auto-apply forced updates once — never loop
  useEffect(() => {
    if (update?.force && !applying && !appliedOnce.current) {
      const t = setTimeout(() => {
        applyUpdate();
      }, 1800);
      return () => clearTimeout(t);
    }
  }, [update, applying, applyUpdate]);

  return {
    updateAvailable: !!update,
    force: !!update?.force,
    message: update?.message || '',
    remoteVersion: update?.version || null,
    localVersion,
    applying,
    applyUpdate,
    check,
  };
}
