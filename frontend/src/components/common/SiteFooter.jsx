import React, { useState } from 'react';
import TermsModal from './TermsModal';
import { openCookiePreferences } from './CookieBanner';
import { Mail, MessageCircle } from 'lucide-react';
import {
  SUPPORT_EMAIL,
  WHATSAPP_DISPLAY,
  WIOT,
  adsWhatsAppUrl,
  premiumWhatsAppUrl,
  supportWhatsAppUrl,
} from '@/utils/contacts';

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
              Premium, publicidade/parcerias ou suporte — fala connosco por WhatsApp.
            </p>

            <a
              href={supportWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl border border-border p-3 hover:border-primary/40"
            >
              <MessageCircle className="h-5 w-5 text-emerald-500 shrink-0" />
              <div className="min-w-0">
                <p className="font-medium text-sm">WhatsApp {WHATSAPP_DISPLAY}</p>
                <p className="text-xs text-muted-foreground">Suporte e questões de conta</p>
              </div>
            </a>

            <a
              href={premiumWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl border border-border p-3 hover:border-primary/40"
            >
              <MessageCircle className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="font-medium text-sm">Subscrever Premium</p>
                <p className="text-xs text-muted-foreground">Diz que pretendes subscrever o opstop.org</p>
              </div>
            </a>

            <a
              href={adsWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl border border-border p-3 hover:border-primary/40"
            >
              <MessageCircle className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="font-medium text-sm">Publicidade / parcerias</p>
                <p className="text-xs text-muted-foreground">Campanhas no feed e sidebar</p>
              </div>
            </a>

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
