import React from 'react';
import { RefreshCw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useForceUpdate } from '@/hooks/useForceUpdate';
import { motion, AnimatePresence } from 'framer-motion';

export default function ForceUpdateBanner() {
  const { updateAvailable, force, message, applying, applyUpdate, remoteVersion } = useForceUpdate();

  if (!updateAvailable) return null;

  return (
    <AnimatePresence>
      <>
        {force && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[79] bg-black/60"
            aria-hidden="true"
          />
        )}
        <motion.div
          key="banner"
          initial={{ y: -80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -80, opacity: 0 }}
          className="fixed inset-x-0 top-0 z-[80] safe-area-top"
        >
          <div className="bg-primary text-primary-foreground shadow-xl border-b border-black/10">
            <div className="max-w-3xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <RefreshCw className={`h-5 w-5 shrink-0 mt-0.5 ${applying ? 'animate-spin' : ''}`} />
                <div className="min-w-0">
                  <p className="font-semibold text-sm">
                    {force ? 'Atualização obrigatória' : 'Nova versão disponível'}
                  </p>
                  <p className="text-xs opacity-90 leading-relaxed">
                    {message}
                    {remoteVersion ? ` (${remoteVersion})` : ''}
                    {force ? ' A app instalada / PWA vai atualizar automaticamente…' : ''}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                className="bg-white text-primary hover:bg-white/90 shrink-0"
                disabled={applying}
                onClick={applyUpdate}
              >
                {applying ? (
                  <><Loader2 className="h-4 w-4 animate-spin mr-2" /> A atualizar…</>
                ) : (
                  'Atualizar agora'
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </>
    </AnimatePresence>
  );
}
