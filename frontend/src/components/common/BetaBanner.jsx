import React, { useState } from 'react';
import { FlaskConical, X } from 'lucide-react';
import { BETA_MODE, PREMIUM_ENABLED } from '@/config/features';

const DISMISS_KEY = 'opstop-beta-banner-dismissed';

export default function BetaBanner() {
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (!BETA_MODE || hidden) return null;

  return (
    <div className="relative z-[42] border-b border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-100">
      <div className="max-w-5xl mx-auto px-3 sm:px-4 py-2 flex items-start gap-2.5">
        <FlaskConical className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
        <p className="flex-1 text-[11px] sm:text-xs leading-relaxed">
          <strong className="font-semibold">OPSTOP em BETA</strong>
          {' — '}podem ocorrer atualizações frequentes enquanto estabilizamos a app.
          {!PREMIUM_ENABLED && (
            <>
              {' '}Planos <strong className="font-semibold">Premium / Plus</strong> chegam mais tarde
              e não estão disponíveis nesta fase.
            </>
          )}
        </p>
        <button
          type="button"
          className="p-1 rounded-md text-amber-800/70 dark:text-amber-200/70 hover:bg-amber-500/20 shrink-0"
          aria-label="Fechar aviso beta"
          onClick={() => {
            try {
              sessionStorage.setItem(DISMISS_KEY, '1');
            } catch {
              /* ignore */
            }
            setHidden(true);
          }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
