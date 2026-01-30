import React, { useState } from 'react';
import { Flag, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AlertModal from '@/components/common/AlertModal';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { createReport } from '@/services/appwriteReports';

const REPORT_REASONS = {
  spam: 'Spam',
  harassment: 'Assédio',
  inappropriate: 'Conteúdo inadequado',
  misinformation: 'Informação falsa',
  other: 'Outro'
};

export default function ReportButton({ targetType, targetId, onReported }) {
  const [showDialog, setShowDialog] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '', type: 'info' });

  const handleOpen = () => {
    setShowDialog(true);
    setSelectedReason('');
    setDescription('');
    setSuccess(false);
  };

  const handleSubmit = async () => {
    if (!selectedReason) return;

    setIsSubmitting(true);
    try {
      const result = await createReport(
        targetType,
        targetId,
        selectedReason,
        description.trim() || null
      );

      if (result.success) {
        setSuccess(true);
        if (onReported) {
          onReported();
        }

        // Close dialog after 2 seconds
        setTimeout(() => {
          setShowDialog(false);
          setSuccess(false);
        }, 2000);
      } else {
        setAlertModal({ 
          open: true, 
          title: 'Erro', 
          message: result.error?.message || 'Erro ao enviar denúncia', 
          type: 'error' 
        });
      }
    } catch (error) {
      console.error('Error submitting report:', error);
      setAlertModal({ 
        open: true, 
        title: 'Erro', 
        message: error.message || 'Erro ao enviar denúncia', 
        type: 'error' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleOpen}
        className="text-muted-foreground hover:text-red-500 hover:bg-red-500/10 h-8 px-2"
        title="Denunciar"
      >
        <Flag className="h-4 w-4" />
      </Button>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-card border-border text-foreground max-w-md p-6">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-foreground">Denunciar {targetType === 'post' ? 'Publicação' : 'Comentário'}</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Por favor, seleciona o motivo da denúncia
            </DialogDescription>
          </DialogHeader>

          {success ? (
            <div className="flex flex-col items-center justify-center py-8 text-center px-4">
              <CheckCircle2 className="h-12 w-12 text-green-500 mb-4" />
              <p className="text-foreground font-medium">Denúncia enviada com sucesso</p>
              <p className="text-sm text-muted-foreground mt-2">Obrigado por reportar</p>
            </div>
          ) : (
            <div className="space-y-4 px-0">
              <div className="space-y-2">
                <Label className="text-foreground">Motivo</Label>
                <div className="grid grid-cols-1 gap-2">
                  {Object.entries(REPORT_REASONS).map(([value, label]) => (
                    <label
                      key={value}
                      className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:bg-muted/50 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="reason"
                        value={value}
                        checked={selectedReason === value}
                        onChange={(e) => setSelectedReason(e.target.value)}
                        className="w-4 h-4 text-primary"
                      />
                      <span className="text-foreground">{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-foreground">
                  Descrição (opcional)
                </Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Fornece mais detalhes sobre a denúncia..."
                  className="min-h-[100px] bg-background border-border text-foreground"
                  maxLength={500}
                />
                <p className="text-xs text-muted-foreground">{description.length}/500</p>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setShowDialog(false)}
                  className="flex-1"
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!selectedReason || isSubmitting}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      A enviar...
                    </>
                  ) : (
                    'Enviar Denúncia'
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Alert Modal */}
      <AlertModal
        open={alertModal.open}
        onClose={() => setAlertModal({ ...alertModal, open: false })}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />
    </>
  );
}
