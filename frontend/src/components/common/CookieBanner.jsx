import React, { useState, useEffect } from 'react';
import { Cookie, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import TermsModal from './TermsModal';
import {
  COOKIE_CONSENT_KEY,
  COOKIE_PREFS_KEY,
  emitCookiePrefsChanged,
  emitCookieBannerState,
} from '@/utils/cookieConsent';

const OPEN_EVENT = 'opstop-open-cookies';

export function openCookiePreferences() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT));
  }
}

export default function CookieBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!consent) {
      const t = setTimeout(() => setShowBanner(true), 400);
      return () => clearTimeout(t);
    }
    try {
      const prefs = JSON.parse(localStorage.getItem(COOKIE_PREFS_KEY) || '{}');
      setAnalytics(!!prefs.analytics);
      setMarketing(!!prefs.marketing);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    emitCookieBannerState(showBanner);
  }, [showBanner]);

  useEffect(() => {
    const open = () => {
      try {
        const prefs = JSON.parse(localStorage.getItem(COOKIE_PREFS_KEY) || '{}');
        setAnalytics(!!prefs.analytics);
        setMarketing(!!prefs.marketing);
      } catch {
        /* ignore */
      }
      setShowDetails(true);
      setShowBanner(true);
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  const persist = (status, prefs) => {
    localStorage.setItem(COOKIE_CONSENT_KEY, status);
    localStorage.setItem(`${COOKIE_CONSENT_KEY}-date`, new Date().toISOString());
    localStorage.setItem(COOKIE_PREFS_KEY, JSON.stringify(prefs));
    emitCookiePrefsChanged(prefs);
    setShowBanner(false);
    setShowDetails(false);
    emitCookieBannerState(false);
  };

  const acceptAll = () => {
    persist('accepted', { necessary: true, analytics: true, marketing: true });
  };

  const rejectOptional = () => {
    persist('rejected', { necessary: true, analytics: false, marketing: false });
  };

  const saveCustom = () => {
    persist('custom', { necessary: true, analytics, marketing });
  };

  if (!showBanner) {
    return <TermsModal open={showTerms} onOpenChange={setShowTerms} />;
  }

  return (
    <>
      <AnimatePresence>
        {showBanner && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 z-[60] bg-background border-t border-border shadow-2xl safe-area-bottom"
          >
            <div className="max-w-3xl mx-auto px-4 py-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-primary/10 p-2 shrink-0">
                  <Cookie className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground text-sm mb-1 flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5" /> Cookies e RGPD
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Usamos cookies essenciais para autenticação e segurança. Cookies de estatística e marketing
                    só com o teu consentimento (RGPD / ePrivacy). Podes aceitar, recusar os opcionais ou personalizar.
                    Consulta também os{' '}
                    <button
                      type="button"
                      className="text-primary underline font-medium"
                      onClick={() => setShowTerms(true)}
                    >
                      Termos e Condições
                    </button>
                    .
                  </p>
                </div>
              </div>

              {showDetails && (
                <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-2 text-xs">
                  <label className="flex items-center justify-between gap-3">
                    <span>
                      <strong className="text-foreground">Essenciais</strong>
                      <span className="block text-muted-foreground">Sessão, segurança, preferências básicas — sempre ativos.</span>
                    </span>
                    <input type="checkbox" checked disabled className="h-4 w-4" />
                  </label>
                  <label className="flex items-center justify-between gap-3">
                    <span>
                      <strong className="text-foreground">Estatística</strong>
                      <span className="block text-muted-foreground">
                        Cloudflare Web Analytics (visitas únicas, páginas, referrers) — sem cookies de tracking.
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[hsl(var(--primary))]"
                      checked={analytics}
                      onChange={(e) => setAnalytics(e.target.checked)}
                    />
                  </label>
                  <label className="flex items-center justify-between gap-3">
                    <span>
                      <strong className="text-foreground">Marketing</strong>
                      <span className="block text-muted-foreground">Personalização e campanhas (se aplicável).</span>
                    </span>
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[hsl(var(--primary))]"
                      checked={marketing}
                      onChange={(e) => setMarketing(e.target.checked)}
                    />
                  </label>
                  <Button size="sm" className="w-full mt-1" onClick={saveCustom}>
                    Guardar preferências
                  </Button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <Button onClick={acceptAll} className="flex-1 h-11">
                  Aceitar todos
                </Button>
                <Button onClick={rejectOptional} variant="outline" className="flex-1 h-11">
                  Só essenciais
                </Button>
                <Button
                  onClick={() => setShowDetails((v) => !v)}
                  variant="ghost"
                  className="flex-1 h-11"
                >
                  {showDetails ? 'Ocultar' : 'Personalizar'}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <TermsModal open={showTerms} onOpenChange={setShowTerms} />
    </>
  );
}
