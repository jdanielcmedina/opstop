import React from 'react';
import { X, Download, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { motion, AnimatePresence } from 'framer-motion';

export default function InstallBanner() {
  const { isInstallable, isInstalled, isIOS, install, dismiss } = usePWAInstall();

  if (!isInstallable || isInstalled) {
    return null;
  }

  return (
    <AnimatePresence>
      {isInstallable && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          className="fixed top-0 left-0 right-0 z-[45] bg-primary text-primary-foreground shadow-lg safe-area-top"
        >
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1">
              {isIOS ? (
                <>
                  <Share2 className="h-5 w-5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-semibold text-sm">Instala a OPSTOP no teu iPhone</p>
                    <p className="text-xs opacity-90">
                      Toca no ícone <Share2 className="h-3 w-3 inline" /> e seleciona "Adicionar ao Ecrã Inicial"
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <Download className="h-5 w-5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-semibold text-sm">Instala a OPSTOP</p>
                    <p className="text-xs opacity-90">
                      Adiciona ao ecrã inicial para acesso rápido
                    </p>
                  </div>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isIOS && (
                <Button
                  onClick={install}
                  size="sm"
                  variant="secondary"
                  className="bg-white/20 hover:bg-white/30 text-white border-0"
                >
                  Instalar
                </Button>
              )}
              <button
                onClick={dismiss}
                className="p-1 hover:bg-white/20 rounded-full transition-colors"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
