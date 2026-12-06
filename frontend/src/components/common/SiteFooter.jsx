import React, { useState } from 'react';
import TermsModal from './TermsModal';
import { openCookiePreferences } from './CookieBanner';
import { Mail } from 'lucide-react';

export default function SiteFooter({ className = '' }) {
  const [showTerms, setShowTerms] = useState(false);
  const [showContact, setShowContact] = useState(false);

  return (
    <>
      <footer className={`border-t border-border/50 bg-background/80 ${className}`}>
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm">
            <button
              type="button"
              className="text-muted-foreground hover:text-primary underline-offset-2 hover:underline"
              onClick={() => setShowTerms(true)}
            >
              Termos e Condições
            </button>
            <button
              type="button"
              className="text-muted-foreground hover:text-primary underline-offset-2 hover:underline"
              onClick={() => openCookiePreferences()}
            >
              Cookies / RGPD
            </button>
            <button
              type="button"
              className="text-muted-foreground hover:text-primary underline-offset-2 hover:underline inline-flex items-center gap-1"
              onClick={() => setShowContact(true)}
            >
              <Mail className="h-3.5 w-3.5" /> Contactos
            </button>
            <a
              href="/subscription"
              className="text-muted-foreground hover:text-primary underline-offset-2 hover:underline"
            >
              Premium
            </a>
          </div>
          <p className="text-center text-[11px] text-muted-foreground">
            OPSTOP · alertas comunitários de trânsito em Portugal
          </p>
        </div>
      </footer>

      <TermsModal open={showTerms} onOpenChange={setShowTerms} />

      {showContact && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/60 p-4"
          onClick={() => setShowContact(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-popover text-popover-foreground p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold">Contactos</h3>
            <p className="text-sm text-muted-foreground">
              Para suporte, privacidade (RGPD) ou parcerias de publicidade:
            </p>
            <a
              href="mailto:contacto@opstop.org?subject=Contacto%20OPSTOP"
              className="flex items-center gap-2 text-primary font-medium text-sm break-all"
            >
              <Mail className="h-4 w-4 shrink-0" />
              contacto@opstop.org
            </a>
            <p className="text-xs text-muted-foreground">
              Resposta habitual em dias úteis. Indica o email da tua conta OPSTOP se o pedido for sobre a conta.
            </p>
            <button
              type="button"
              className="w-full h-10 rounded-lg bg-primary text-white font-medium"
              onClick={() => setShowContact(false)}
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
