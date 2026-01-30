import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Loader2,
  Camera,
  X,
  AlertTriangle
} from 'lucide-react';
import { updatePost } from '@/services/appwritePosts';
import { getPostFileUrl } from '@/config/appwrite';
import AlertModal from '@/components/common/AlertModal';

export default function EditPostModal({ open, onClose, post, onSuccess, user }) {
  const [formData, setFormData] = useState({
    description: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [currentMediaUrls, setCurrentMediaUrls] = useState([]); // Array of current media URLs
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '', type: 'info' });

  useEffect(() => {
    if (open && post) {
      setFormData({
        description: post.description || '',
      });
      setImageFiles([]);
      setImagePreviews([]);
      // Set current media URLs if exists (can be array or single URL)
      const rawMediaUrls = post.mediaUrls || (post.imageUrl ? [post.imageUrl] : []);
      const fullMediaUrls = rawMediaUrls.map(url => {
        if (!url) return null;
        if (url.startsWith('http://') || url.startsWith('https://')) {
          return url;
        }
        // If it's a file ID, get the full URL from posts bucket
        return getPostFileUrl(url);
      }).filter(Boolean);
      setCurrentMediaUrls(fullMediaUrls);
    }
  }, [open, post]);

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      // Filter to only images and videos
      const mediaFiles = files.filter(file => 
        file.type.startsWith('image/') || file.type.startsWith('video/')
      );
      
      // Count current images and videos
      const currentImages = imageFiles.filter(f => f.type.startsWith('image/')).length;
      const currentVideos = imageFiles.filter(f => f.type.startsWith('video/')).length;
      
      // Separate new files by type
      const newImages = mediaFiles.filter(f => f.type.startsWith('image/'));
      const newVideos = mediaFiles.filter(f => f.type.startsWith('video/'));
      
      // Calculate how many we can add
      const maxImages = 5;
      const maxVideos = 2;
      const imagesToAdd = Math.min(newImages.length, maxImages - currentImages);
      const videosToAdd = Math.min(newVideos.length, maxVideos - currentVideos);
      
      // Combine allowed files
      const allowedNewFiles = [
        ...newImages.slice(0, imagesToAdd),
        ...newVideos.slice(0, videosToAdd)
      ];
      
      if (allowedNewFiles.length < mediaFiles.length) {
        const rejectedCount = mediaFiles.length - allowedNewFiles.length;
        let message = '';
        if (currentImages >= maxImages && newImages.length > 0) {
          message = `Máximo de ${maxImages} fotos permitidas.`;
        }
        if (currentVideos >= maxVideos && newVideos.length > 0) {
          if (message) message += ' ';
          message += `Máximo de ${maxVideos} vídeos permitidos.`;
        }
        setAlertModal({ 
          open: true, 
          title: 'Limite Excedido', 
          message: message || `${rejectedCount} ficheiro(s) não foram adicionados. Máximo: ${maxImages} fotos e ${maxVideos} vídeos.`, 
          type: 'warning' 
        });
      }
      
      if (allowedNewFiles.length > 0) {
        const newFiles = [...imageFiles, ...allowedNewFiles];
        setImageFiles(newFiles);
        setImagePreviews(newFiles.map(file => URL.createObjectURL(file)));
        // Don't clear current media URLs - we'll combine them with new files
      }
    }
  };

  const removeImage = (index, isCurrent = false) => {
    if (isCurrent) {
      // Remove from current media URLs
      const newMediaUrls = currentMediaUrls.filter((_, i) => i !== index);
      setCurrentMediaUrls(newMediaUrls);
    } else {
      // Remove from new files
      const newFiles = imageFiles.filter((_, i) => i !== index);
      const newPreviews = imagePreviews.filter((_, i) => i !== index);
      setImageFiles(newFiles);
      setImagePreviews(newPreviews);
    }
  };

  const handleSubmit = async () => {
    // Validate: must have either description or image
    const hasDescription = formData.description && formData.description.trim();
    const hasImage = imageFiles.length > 0 || currentMediaUrls.length > 0;

    if (!hasDescription && !hasImage) {
      setAlertModal({ 
        open: true, 
        title: 'Aviso', 
        message: 'A publicação deve ter pelo menos uma descrição ou uma imagem. Se quiseres eliminar a publicação, usa o botão de eliminar.', 
        type: 'warning' 
      });
      return;
    }

    // If removing image and no description, warn
    if (!hasDescription && currentMediaUrls.length > 0 && imageFiles.length === 0) {
      setAlertModal({ 
        open: true, 
        title: 'Aviso', 
        message: 'Não podes remover a imagem sem ter texto. Adiciona uma descrição ou elimina a publicação.', 
        type: 'warning' 
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('description', formData.description || '');
      
      // Extract file IDs from current media URLs (Appwrite file IDs or full URLs)
      const currentMediaFileIds = currentMediaUrls.map(url => {
        // If it's a full Appwrite URL, extract the file ID
        if (url.includes('/storage/buckets/') && url.includes('/files/')) {
          const match = url.match(/\/files\/([^\/]+)\//);
          return match ? match[1] : null;
        }
        // If it's already a file ID (not a URL), use it
        // Otherwise, it might be an old URL format - we'll need to handle it
        return url;
      }).filter(Boolean);

      const result = await updatePost(
        post.id || post.$id,
        {
          description: formData.description || '',
          mediaUrls: currentMediaFileIds.length > 0 ? currentMediaFileIds : undefined
        },
        imageFiles
      );

      if (result.success) {
        if (onSuccess) onSuccess();
        onClose();
      } else {
        setAlertModal({ 
          open: true, 
          title: 'Erro', 
          message: result.error?.message || 'Erro ao atualizar publicação. Tenta novamente.', 
          type: 'error' 
        });
      }
    } catch (error) {
      console.error('Error updating post:', error);
      setAlertModal({ 
        open: true, 
        title: 'Erro', 
        message: error.message || 'Erro ao atualizar publicação. Tenta novamente.', 
        type: 'error' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isValid = (formData.description && formData.description.trim()) || imageFiles.length > 0 || currentMediaUrls.length > 0;

  return (
    <>
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground p-4 lg:p-6 max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-xl font-bold text-foreground">Editar Publicação</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label className="text-foreground">Descrição *</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Descreve a ocorrência em detalhe..."
              className="bg-background border-border text-foreground placeholder:text-muted-foreground min-h-[100px]"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-foreground">Imagens/Vídeos (opcional, máx. 5 fotos e 2 vídeos)</Label>
            <div className="grid grid-cols-3 gap-2">
              {/* Current media from post */}
              {currentMediaUrls.map((url, idx) => {
                const isVideo = url?.includes('.mp4') || url?.includes('.webm') || url?.includes('.mov');
                return (
                  <div key={`current-${idx}`} className="relative">
                    {isVideo ? (
                      <video 
                        src={url} 
                        className="w-full h-24 object-cover rounded-lg"
                        muted
                      />
                    ) : (
                      <img 
                        src={url} 
                        alt={`Current Media ${idx + 1}`} 
                        className="w-full h-24 object-cover rounded-lg"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx, true)}
                      className="absolute top-1 right-1 p-1 bg-black/50 rounded-full hover:bg-black/70"
                    >
                      <X className="h-3 w-3 text-white" />
                    </button>
                  </div>
                );
              })}
              
              {/* New images/videos preview */}
              {imagePreviews.map((preview, idx) => {
                const file = imageFiles[idx];
                const isVideo = file?.type?.startsWith('video/');
                return (
                  <div key={`new-${idx}`} className="relative">
                    {isVideo ? (
                      <video 
                        src={preview} 
                        className="w-full h-24 object-cover rounded-lg"
                        muted
                      />
                    ) : (
                      <img 
                        src={preview} 
                        alt={`Preview ${idx + 1}`} 
                        className="w-full h-24 object-cover rounded-lg"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx, false)}
                      className="absolute top-1 right-1 p-1 bg-black/50 rounded-full hover:bg-black/70"
                    >
                      <X className="h-3 w-3 text-white" />
                    </button>
                  </div>
                );
              })}
              
              {/* Add more button */}
              {(() => {
                const currentImages = currentMediaUrls.filter(url => url.match(/\.(jpeg|jpg|png|gif|webp)$/i)).length;
                const currentVideos = currentMediaUrls.filter(url => url.match(/\.(mp4|webm|mov|ogg)$/i)).length;
                const newImages = imageFiles.filter(f => f.type.startsWith('image/')).length;
                const newVideos = imageFiles.filter(f => f.type.startsWith('video/')).length;
                const totalImages = currentImages + newImages;
                const totalVideos = currentVideos + newVideos;
                const canAddMore = totalImages < 5 || totalVideos < 2;
                const totalMedia = currentMediaUrls.length + imagePreviews.length;
                return canAddMore && totalMedia < 7; // Max 7 total (5 images + 2 videos)
              })() && (
                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors">
                  <Camera className="h-5 w-5 text-muted-foreground mb-1" />
                  <span className="text-xs text-muted-foreground">+</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleImageChange}
                    className="hidden"
                    multiple
                  />
                </label>
              )}
            </div>
            
            {/* Show add button if no media at all */}
            {currentMediaUrls.length === 0 && imagePreviews.length === 0 && (
              <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors">
                <Camera className="h-6 w-6 text-muted-foreground mb-1" />
                <span className="text-sm text-muted-foreground">Adicionar fotos/vídeos</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleImageChange}
                  className="hidden"
                  multiple
                />
              </label>
            )}
          </div>

          <div className="flex items-center gap-2 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-yellow-500 flex-shrink-0" />
            <p className="text-sm text-foreground">
              <strong>Atenção:</strong> A publicação deve ter pelo menos uma descrição ou uma imagem.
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
                'Atualizar Publicação'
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
