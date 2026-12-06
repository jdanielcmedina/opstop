import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import TermsModal from './TermsModal';
import { openCookiePreferences } from './CookieBanner';
import { LifeBuoy, Mail, Megaphone, Crown } from 'lucide-react';
import { SUPPORT_EMAIL, WIOT } from '@/utils/contacts';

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
            <Link
              to="/support"
              className="text-muted-foreground hover:text-primary underline-offset-2 hover:underline"
            >
              Suporte
            </Link>
            <Link
              to="/subscription"
              className="text-muted-foreground hover:text-primary underline-offset-2 hover:underline"
            >
              Premium
            </Link>
          </div>
          <p className="text-center text-[11px] text-muted-foreground">
            OPSTOP · alertas comunitários de trânsito em Portugal
          </p>
          <p className="text-center text-[11px] text-muted-foreground">
            {WIOT.short}{' '}
            <a
              href={WIOT.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground/80 hover:text-primary underline-offset-2 hover:underline font-medium"
            >
              [{WIOT.label}]
            </a>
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
            className="w-full max-w-md rounded-2xl border border-border bg-popover text-popover-foreground p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold">Contactos</h3>
            <p className="text-sm text-muted-foreground">
              Usa o canal de tickets na app. Na primeira resposta da OPSTOP recebes um email (só uma vez por pedido).
            </p>

            <Link
              to="/support?category=support&new=1"
              onClick={() => setShowContact(false)}
              className="flex items-center gap-3 rounded-xl border border-border p-3 hover:border-primary/40"
            >
              <LifeBuoy className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="font-medium text-sm">Suporte</p>
                <p className="text-xs text-muted-foreground">Conta, app, privacidade</p>
              </div>
            </Link>

            <Link
              to="/support?category=premium&new=1"
              onClick={() => setShowContact(false)}
              className="flex items-center gap-3 rounded-xl border border-border p-3 hover:border-primary/40"
            >
              <Crown className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="font-medium text-sm">Subscrever Premium</p>
                <p className="text-xs text-muted-foreground">Diz que pretendes subscrever o opstop.org</p>
              </div>
            </Link>

            <Link
              to="/support?category=ads&new=1"
              onClick={() => setShowContact(false)}
              className="flex items-center gap-3 rounded-xl border border-border p-3 hover:border-primary/40"
            >
              <Megaphone className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="font-medium text-sm">Publicidade / parcerias</p>
                <p className="text-xs text-muted-foreground">Campanhas no feed e sidebar</p>
              </div>
            </Link>

            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=Contacto%20OPSTOP`}
              className="flex items-center gap-2 text-primary font-medium text-sm break-all"
            >
              <Mail className="h-4 w-4 shrink-0" />
              {SUPPORT_EMAIL}
            </a>

            <p className="text-[11px] text-muted-foreground">
              {WIOT.short}{' '}
              <a href={WIOT.url} target="_blank" rel="noopener noreferrer" className="underline">
                {WIOT.label}
              </a>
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
