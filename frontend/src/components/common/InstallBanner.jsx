import React, { useEffect, useState } from 'react';
import {
  Download, Share2, PlusSquare, MoreVertical, Smartphone, CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import {
  COOKIE_BANNER_EVENT,
  COOKIE_PREFS_EVENT,
  hasCookieConsentDecision,
} from '@/utils/cookieConsent';

const AFTER_COOKIES_DELAY_MS = 900;
const NO_COOKIES_DELAY_MS = 1800;

function Step({ n, children }) {
  return (
    <li className="flex gap-3 text-sm leading-relaxed">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-bold">
        {n}
      </span>
      <span className="text-foreground/90 pt-0.5">{children}</span>
    </li>
  );
}

export default function InstallBanner() {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    canNativeInstall,
    install,
    dismiss,
  } = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [cookiesClear, setCookiesClear] = useState(() => hasCookieConsentDecision());

  useEffect(() => {
    if (hasCookieConsentDecision()) {
      setCookiesClear(true);
    }
    const onBanner = (e) => {
      const active = !!(e?.detail && e.detail.active);
      if (active) {
        setCookiesClear(false);
        setOpen(false);
      } else {
        // Banner closed — allow install after a short beat
        setCookiesClear(true);
      }
    };
    const onPrefs = () => setCookiesClear(true);
    window.addEventListener(COOKIE_BANNER_EVENT, onBanner);
    window.addEventListener(COOKIE_PREFS_EVENT, onPrefs);
    return () => {
      window.removeEventListener(COOKIE_BANNER_EVENT, onBanner);
      window.removeEventListener(COOKIE_PREFS_EVENT, onPrefs);
    };
  }, []);

  useEffect(() => {
    if (!isInstallable || isInstalled || !cookiesClear) {
      setOpen(false);
      return undefined;
    }
    const delay = hasCookieConsentDecision() ? AFTER_COOKIES_DELAY_MS : NO_COOKIES_DELAY_MS;
    const t = setTimeout(() => setOpen(true), delay);
    return () => clearTimeout(t);
  }, [isInstallable, isInstalled, cookiesClear]);

  const close = (remember = true) => {
    setOpen(false);
    if (remember) dismiss();
  };

  const handleNativeInstall = async () => {
    setInstalling(true);
    try {
      const result = await install();
      if (result?.outcome === 'accepted') {
        setOpen(false);
      }
    } finally {
      setInstalling(false);
    }
  };

  if (isInstalled || !isInstallable) return null;

  const platformLabel = isIOS ? 'iPhone / iPad' : isAndroid ? 'Android' : 'este dispositivo';

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close(true);
        else setOpen(true);
      }}
    >
      <DialogContent className="sm:max-w-md p-0 overflow-hidden gap-0 z-[70]">
        <div className="bg-primary text-primary-foreground px-5 pt-5 pb-4">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-xl bg-black/25 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
              <img src="/icon-192x192.png" alt="" className="h-11 w-11 object-cover" />
            </div>
            <DialogHeader className="space-y-1 text-left">
              <DialogTitle className="text-lg text-primary-foreground">
                Instala a OPSTOP no ecrã principal
              </DialogTitle>
              <DialogDescription className="text-primary-foreground/85 text-sm">
                Detetámos {platformLabel}. Em poucos passos ficas com a app como atalho — mais rápida e sempre à mão.
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        <div className="px-5 py-4 space-y-4">
          {isIOS ? (
            <ol className="space-y-3">
              <Step n={1}>
                No Safari, toca no botão <Share2 className="inline h-3.5 w-3.5 text-primary" /> <strong>Partilhar</strong> (barra inferior).
              </Step>
              <Step n={2}>
                Desliza e escolhe <PlusSquare className="inline h-3.5 w-3.5 text-primary" /> <strong>Adicionar ao Ecrã Principal</strong>.
              </Step>
              <Step n={3}>
                Confirma em <strong>Adicionar</strong>. O ícone OPSTOP aparece no ecrã inicial.
              </Step>
            </ol>
          ) : isAndroid ? (
            <ol className="space-y-3">
              {canNativeInstall ? (
                <Step n={1}>
                  Toca em <strong>Instalar agora</strong> abaixo — o Chrome mostra o diálogo oficial.
                </Step>
              ) : (
                <Step n={1}>
                  No Chrome, abre o menu <MoreVertical className="inline h-3.5 w-3.5 text-primary" /> (três pontos, canto superior).
                </Step>
              )}
              <Step n={2}>
                {canNativeInstall
                  ? <>Se preferires manualmente: menu <MoreVertical className="inline h-3.5 w-3.5 text-primary" /> → <strong>Instalar aplicação</strong> ou <strong>Adicionar ao ecrã principal</strong>.</>
                  : <>Escolhe <strong>Instalar aplicação</strong> ou <strong>Adicionar ao ecrã principal</strong>.</>}
              </Step>
              <Step n={3}>
                Confirma. A OPSTOP fica no ecrã inicial como uma app.
              </Step>
            </ol>
          ) : (
            <ol className="space-y-3">
              <Step n={1}>
                No Chrome/Edge, usa o ícone de instalação na barra de endereço, ou o botão abaixo.
              </Step>
              <Step n={2}>
                Confirma <strong>Instalar</strong> para abrir a OPSTOP em janela própria.
              </Step>
            </ol>
          )}

          <div className="rounded-lg border border-border/60 bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground flex gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <p>
              Depois de instalada, abre pelo ícone do ecrã principal. Atualizações chegam automaticamente.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={() => close(true)}>
              Agora não
            </Button>
            {isIOS ? (
              <Button type="button" className="flex-1" onClick={() => close(true)}>
                <Share2 className="h-4 w-4 mr-2" /> Já sei — Partilhar
              </Button>
            ) : canNativeInstall ? (
              <Button type="button" className="flex-1" disabled={installing} onClick={handleNativeInstall}>
                <Download className="h-4 w-4 mr-2" />
                {installing ? 'A abrir…' : 'Instalar agora'}
              </Button>
            ) : (
              <Button type="button" className="flex-1" onClick={() => close(true)}>
                <Download className="h-4 w-4 mr-2" /> Entendi
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
