import React, { useState, useEffect } from 'react';
import { Cookie, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';

const COOKIE_CONSENT_KEY = 'opstop-cookie-consent';

export default function CookieBanner() {
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!consent) {
      // Show banner after a short delay
      setTimeout(() => setShowBanner(true), 500);
    }
  }, []);

  const acceptCookies = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, 'accepted');
    localStorage.setItem(`${COOKIE_CONSENT_KEY}-date`, Date.now().toString());
    setShowBanner(false);
  };

  const rejectCookies = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, 'rejected');
    localStorage.setItem(`${COOKIE_CONSENT_KEY}-date`, Date.now().toString());
    setShowBanner(false);
  };

  if (!showBanner) {
    return null;
  }

  return (
    <AnimatePresence>
      {showBanner && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-lg safe-area-bottom"
        >
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="flex items-start gap-3 flex-1">
                <Cookie className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-semibold text-foreground text-sm mb-1">
                    Utilizamos cookies
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Utilizamos cookies para melhorar a tua experiência, analisar o tráfego do site e personalizar conteúdo. 
                    Ao continuar, aceitas a nossa utilização de cookies.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  onClick={acceptCookies}
                  size="sm"
                  className="flex-1 sm:flex-none"
                >
                  Aceitar
                </Button>
                <Button
                  onClick={rejectCookies}
                  size="sm"
                  variant="outline"
                  className="flex-1 sm:flex-none"
                >
                  Recusar
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
