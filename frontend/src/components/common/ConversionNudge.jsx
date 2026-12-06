import React, { useEffect, useState } from 'react';
import { Crown, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { PREMIUM_ENABLED } from '@/config/features';

const DISMISS_KEY = 'opstop-premium-nudge-dismissed';

export default function ConversionNudge({ user, userProfile, onRegister }) {
  const [visible, setVisible] = useState(false);

  const plan = (userProfile?.subscription_status || user?.subscription_status || 'free').toLowerCase();
  const isPremium = plan === 'plus' || plan === 'premium' || plan === 'pro';

  useEffect(() => {
    if (!PREMIUM_ENABLED) {
      setVisible(false);
      return;
    }
    if (!user) {
      // Guest soft prompt after a short delay on authenticated shell only — guests use landing CTAs
      setVisible(false);
      return;
    }
    if (isPremium) {
      setVisible(false);
      return;
    }
    const dismissed = sessionStorage.getItem(DISMISS_KEY);
    if (dismissed) {
      setVisible(false);
      return;
    }
    const t = setTimeout(() => setVisible(true), 12000);
    return () => clearTimeout(t);
  }, [user, isPremium]);

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, '1');
    setVisible(false);
  };

  if (!PREMIUM_ENABLED || !user || isPremium) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          className="fixed left-4 right-4 sm:left-auto sm:right-6 sm:w-[360px] bottom-24 sm:bottom-28 z-40"
        >
          <div className="rounded-2xl border border-primary/30 bg-background/95 backdrop-blur shadow-xl p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <Crown className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                  Desbloqueia o Premium <Sparkles className="h-3.5 w-3.5 text-primary" />
                </p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Mapa avançado, menos anúncios e distintivo no perfil. Pede Premium via ticket de suporte.
                </p>
              </div>
              <button type="button" onClick={dismiss} className="p-1 text-muted-foreground hover:text-foreground" aria-label="Fechar">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <Button className="flex-1 h-10" onClick={() => { window.location.href = '/support?category=premium&new=1'; }}>
                Pedir Premium
              </Button>
              <Button variant="outline" className="h-10" onClick={dismiss}>
                Agora não
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function RegisterIncentiveBanner({ onRegister }) {
  return (
    <div className="rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/10 via-background to-background p-5 space-y-3 text-left">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">Conta gratuita</p>
      <h3 className="text-lg font-bold text-foreground">Regista-te e vê o feed completo</h3>
      <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
        <li>Alertas na tua zona e nos teus concelhos favoritos</li>
        <li>Publica operações STOP e ajuda outros condutores</li>
        <li>Chat e perfil — acesso em segundos via magic link</li>
      </ul>
      <Button onClick={onRegister} className="w-full h-11 font-semibold">
        Criar conta grátis
      </Button>
      <p className="text-[11px] text-muted-foreground text-center">
        Sem password. Confirma o email e entras de imediato.
      </p>
    </div>
  );
}
