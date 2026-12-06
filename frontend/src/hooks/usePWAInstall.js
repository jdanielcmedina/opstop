import { useState, useEffect, useCallback } from 'react';

const DISMISS_KEY = 'pwa-install-dismissed';
const DISMISS_MS = 7 * 24 * 60 * 60 * 1000;

function detectPlatform() {
  if (typeof navigator === 'undefined') {
    return { isIOS: false, isAndroid: false, isMobile: false, isStandalone: false };
  }
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid || /Mobile/i.test(ua);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true ||
    document.referrer.includes('android-app://');
  return { isIOS, isAndroid, isMobile, isStandalone };
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [platform, setPlatform] = useState(() => detectPlatform());
  const [dismissed, setDismissed] = useState(true); // start true to avoid flash
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const p = detectPlatform();
    setPlatform(p);

    const raw = localStorage.getItem(DISMISS_KEY);
    const recentlyDismissed = raw && Date.now() - parseInt(raw, 10) < DISMISS_MS;
    setDismissed(!!recentlyDismissed);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleInstalled = () => {
      setDeferredPrompt(null);
      setPlatform((prev) => ({ ...prev, isStandalone: true }));
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    setReady(true);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const isInstalled = platform.isStandalone;
  // Show prompt on mobile browsers when not installed / not recently dismissed.
  // Desktop: only when Chrome offers native install prompt.
  const isInstallable =
    ready &&
    !isInstalled &&
    !dismissed &&
    (platform.isIOS || platform.isAndroid || !!deferredPrompt);

  const install = useCallback(async () => {
    if (!deferredPrompt) return { outcome: 'unavailable' };
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setPlatform((prev) => ({ ...prev, isStandalone: true }));
    }
    return { outcome };
  }, [deferredPrompt]);

  const dismiss = useCallback(() => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setDismissed(true);
  }, []);

  return {
    isInstallable,
    isInstalled,
    isIOS: platform.isIOS,
    isAndroid: platform.isAndroid,
    isMobile: platform.isMobile,
    isStandalone: platform.isStandalone,
    canNativeInstall: !!deferredPrompt,
    ready,
    install,
    dismiss,
  };
}
