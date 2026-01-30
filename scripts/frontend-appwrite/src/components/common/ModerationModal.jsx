import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertTriangle, Loader2 } from 'lucide-react';

export default function ModerationModal({
  open,
  onClose,
  onConfirm,
  title = 'Eliminar Conteúdo',
  message = 'Tens a certeza que queres eliminar este conteúdo? O utilizador será notificado.',
  targetType = 'publicação' // 'publicação' or 'comentário'
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleConfirm = async () => {
    if (!reason.trim()) {
      setError('O motivo da eliminação é obrigatório');
      return;
    }

    if (reason.trim().length < 10) {
      setError('O motivo deve ter pelo menos 10 caracteres');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await onConfirm(reason.trim());
      setReason('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Erro ao eliminar conteúdo');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setReason('');
      setError('');
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md p-6">
        <DialogHeader className="px-0">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-yellow-500" />
            <DialogTitle className="text-yellow-600 dark:text-yellow-400">
              {title}
            </DialogTitle>
          </div>
        </DialogHeader>
        <DialogDescription className="text-foreground pt-2 px-0 pb-4">
          {message}
        </DialogDescription>

        <div className="space-y-4 px-0">
          <div className="space-y-2">
            <Label htmlFor="reason" className="text-foreground">
              Motivo da eliminação *
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError('');
              }}
              placeholder={`Explica o motivo pelo qual estás a eliminar esta ${targetType}...`}
              className="min-h-[100px] resize-none"
              disabled={isLoading}
            />
            {error && (
              <p className="text-sm text-red-500">{error}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Este motivo será enviado ao utilizador que criou o conteúdo.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 px-0">
          <Button
            onClick={handleClose}
            variant="outline"
            className="flex-1 sm:flex-none"
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            variant="destructive"
            className="flex-1 sm:flex-none"
            disabled={isLoading || !reason.trim()}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                A eliminar...
              </>
            ) : (
              'Eliminar'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
