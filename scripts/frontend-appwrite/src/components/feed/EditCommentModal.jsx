import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Loader2,
  Camera,
  X,
  AlertTriangle
} from 'lucide-react';
import { updateComment } from '@/services/appwriteComments';
import { getCommentFileUrl } from '@/config/appwrite';
import AlertModal from '@/components/common/AlertModal';

export default function EditCommentModal({ open, onClose, comment, onSuccess, user }) {
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentImages, setCurrentImages] = useState([]); // Array of { fileId, url }
  const [newImages, setNewImages] = useState([]); // Array of { file, preview }
  const fileInputRef = React.useRef(null);
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '', type: 'info' });

  useEffect(() => {
    if (open && comment) {
      setContent(comment.content || '');
      setNewImages([]);
      
      // Load existing images from mediaUrls or imageUrl (legacy)
      const existingImages = [];
      if (comment.mediaUrls && Array.isArray(comment.mediaUrls) && comment.mediaUrls.length > 0) {
        comment.mediaUrls.forEach(fileId => {
          existingImages.push({
            fileId,
            url: getCommentFileUrl(fileId)
          });
        });
      } else if (comment.imageUrl) {
        // Legacy support
        const fileId = comment.imageUrl.startsWith('http') || comment.imageUrl.startsWith('https')
          ? null
          : comment.imageUrl;
        existingImages.push({
          fileId,
          url: fileId ? getCommentFileUrl(fileId) : comment.imageUrl
        });
      }
      setCurrentImages(existingImages);
    }
  }, [open, comment]);

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    const newFiles = files
      .filter(file => file.type.startsWith('image/') || file.type.startsWith('video/'))
      .map(file => ({
        file,
        preview: URL.createObjectURL(file)
      }));
    
    if (newFiles.length > 0) {
      setNewImages(prev => [...prev, ...newFiles]);
    }
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeCurrentImage = (index) => {
    setCurrentImages(prev => {
      const newImages = [...prev];
      newImages.splice(index, 1);
      return newImages;
    });
  };

  const removeNewImage = (index) => {
    setNewImages(prev => {
      const newImages = [...prev];
      if (newImages[index]?.preview) {
        URL.revokeObjectURL(newImages[index].preview);
      }
      newImages.splice(index, 1);
      return newImages;
    });
  };

  const handleSubmit = async () => {
    // Validate: must have either content or at least one image
    const hasContent = content && content.trim();
    const hasImages = currentImages.length > 0 || newImages.length > 0;

    if (!hasContent && !hasImages) {
      setAlertModal({ 
        open: true, 
        title: 'Aviso', 
        message: 'O comentário deve ter pelo menos um texto ou uma imagem. Se quiseres eliminar o comentário, usa o botão de eliminar.', 
        type: 'warning' 
      });
      return;
    }

    // If removing all images and no content, warn
    if (!hasContent && currentImages.length === 0 && newImages.length === 0) {
      setAlertModal({ 
        open: true, 
        title: 'Aviso', 
        message: 'Não podes remover todas as imagens sem ter texto. Adiciona um texto ou elimina o comentário.', 
        type: 'warning' 
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Get fileIds of images to keep (currentImages that weren't removed)
      const keepFileIds = currentImages.map(img => img.fileId).filter(Boolean);
      const newFiles = newImages.map(img => img.file);
      
      // If no images to keep and no new images, pass empty array to remove all
      const finalKeepFileIds = (keepFileIds.length === 0 && newFiles.length === 0) ? [] : keepFileIds;
      
      const result = await updateComment(
        comment.id || comment.$id, 
        content || '', 
        newFiles.length > 0 ? newFiles : null,
        finalKeepFileIds.length === 0 && newFiles.length === 0 ? [] : finalKeepFileIds
      );

      if (result.success) {
        if (onSuccess) onSuccess();
        onClose();
      } else {
        setAlertModal({ 
          open: true, 
          title: 'Erro', 
          message: result.error?.message || 'Erro ao atualizar comentário. Tenta novamente.', 
          type: 'error' 
        });
      }
    } catch (error) {
      console.error('Error updating comment:', error);
      setAlertModal({ 
        open: true, 
        title: 'Erro', 
        message: error.message || 'Erro ao atualizar comentário. Tenta novamente.', 
        type: 'error' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isValid = (content && content.trim()) || currentImages.length > 0 || newImages.length > 0;

  return (
    <>
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground p-4 lg:p-6 max-w-lg">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-xl font-bold text-foreground">Editar Comentário</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-foreground">Comentário *</Label>
            <Input
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Escreve um comentário..."
              className="bg-background border-border text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-foreground">Imagens/Vídeos (opcional)</Label>
            
            {/* Existing images */}
            {currentImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {currentImages.map((img, index) => (
                  <div key={index} className="relative">
                    {img.url.includes('.mp4') || img.url.includes('.webm') || img.url.includes('.mov') ? (
                      <video 
                        src={img.url} 
                        className="w-32 h-32 object-cover rounded-lg"
                        controls
                      />
                    ) : (
                      <img 
                        src={img.url} 
                        alt={`Imagem ${index + 1}`} 
                        className="w-32 h-32 object-cover rounded-lg"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removeCurrentImage(index)}
                      className="absolute top-1 right-1 p-1 bg-black/50 rounded-full hover:bg-black/70"
                    >
                      <X className="h-3 w-3 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            {/* New images (preview) */}
            {newImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {newImages.map((img, index) => (
                  <div key={index} className="relative">
                    {img.file.type?.startsWith('video/') ? (
                      <video 
                        src={img.preview} 
                        className="w-32 h-32 object-cover rounded-lg"
                        controls
                      />
                    ) : (
                      <img 
                        src={img.preview} 
                        alt={`Preview ${index + 1}`} 
                        className="w-32 h-32 object-cover rounded-lg"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removeNewImage(index)}
                      className="absolute top-1 right-1 p-1 bg-black/50 rounded-full hover:bg-black/70"
                    >
                      <X className="h-3 w-3 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            {/* Add new images button */}
            <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors">
              <Camera className="h-6 w-6 text-muted-foreground mb-1" />
              <span className="text-sm text-muted-foreground">Adicionar fotos/vídeos</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleImageChange}
                multiple
                className="hidden"
              />
            </label>
          </div>

          <div className="flex items-center gap-2 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-yellow-500 flex-shrink-0" />
            <p className="text-sm text-foreground">
              <strong>Atenção:</strong> O comentário deve ter pelo menos um texto ou uma imagem.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!isValid || isSubmitting}
              className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  A atualizar...
                </>
              ) : (
                'Atualizar Comentário'
              )}
            </Button>
          </div>
        </div>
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
