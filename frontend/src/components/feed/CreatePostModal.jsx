import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  AlertTriangle, 
  Car, 
  Shield, 
  Construction, 
  MoreHorizontal,
  MapPin,
  Loader2,
  Camera,
  X
} from 'lucide-react';
import api from '@/config/api';

const categories = [
  { value: 'stop', label: 'Operação STOP', icon: Shield, color: 'text-red-400 bg-red-500/20 border-red-500/30' },
  { value: 'accident', label: 'Acidente', icon: AlertTriangle, color: 'text-orange-400 bg-orange-500/20 border-orange-500/30' },
  { value: 'roubados', label: 'Veículo Roubado', icon: Car, color: 'text-purple-400 bg-purple-500/20 border-purple-500/30' },
  { value: 'condicionamentos', label: 'Trânsito', icon: Construction, color: 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30' },
  { value: 'other', label: 'Outro', icon: MoreHorizontal, color: 'text-slate-400 bg-slate-500/20 border-slate-500/30' },
];

export default function CreatePostModal({ open, onClose, onSuccess, user }) {
  const [formData, setFormData] = useState({
    category: '',
    description: '',
    address: '',
    latitude: null,
    longitude: null,
    district: '',
  });
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  useEffect(() => {
    if (open) {
      setFormData({
        category: '',
        description: '',
        address: '',
        latitude: null,
        longitude: null,
        district: '',
      });
      setImageFiles([]);
      setImagePreviews([]);
    }
  }, [open]);

  const getCurrentLocation = () => {
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setFormData(prev => ({ ...prev, latitude, longitude }));
        
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await response.json();
          const locationName = data.display_name?.split(',').slice(0, 3).join(',') || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
          const district = data.address?.state || data.address?.county || '';
          setFormData(prev => ({ 
            ...prev, 
            address: locationName,
            district: district
          }));
        } catch {
          setFormData(prev => ({ 
            ...prev, 
            address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}` 
          }));
        }
        setIsLocating(false);
      },
      (error) => {
        console.error('Error getting location:', error);
        setIsLocating(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      // Filter to only images and videos
      const mediaFiles = files.filter(file => 
        file.type.startsWith('image/') || file.type.startsWith('video/')
      );
      const newFiles = [...imageFiles, ...mediaFiles].slice(0, 10); // Max 10 media files
      setImageFiles(newFiles);
      setImagePreviews(newFiles.map(file => URL.createObjectURL(file)));
    }
  };

  const removeImage = (index) => {
    const newFiles = imageFiles.filter((_, i) => i !== index);
    const newPreviews = imagePreviews.filter((_, i) => i !== index);
    setImageFiles(newFiles);
    setImagePreviews(newPreviews);
  };

  const handleSubmit = async () => {
    if (!formData.category || !formData.description || !formData.latitude || !formData.longitude || !user) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Create FormData for file upload
      const formDataToSend = new FormData();
      formDataToSend.append('category', formData.category);
      formDataToSend.append('description', formData.description || '');
      formDataToSend.append('district', formData.district || '');
      if (formData.latitude) formDataToSend.append('latitude', formData.latitude);
      if (formData.longitude) formDataToSend.append('longitude', formData.longitude);
      if (formData.address) formDataToSend.append('address', formData.address);
      
      // Add title (using description or category as title)
      formDataToSend.append('title', formData.description?.substring(0, 100) || formData.category || 'Novo Post');
      
      // Add image if exists
      if (imageFiles.length > 0) {
        formDataToSend.append('image', imageFiles[0]);
      }

      await api.post('/posts', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (onSuccess) onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating post:', error);
      alert('Erro ao criar publicação. Tenta novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isValid = formData.category && formData.description && formData.latitude && formData.longitude;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground p-4 lg:p-6">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-xl font-bold text-foreground">Nova Ocorrência</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label className="text-slate-300">Tipo de Ocorrência</Label>
            <div className="grid grid-cols-2 gap-2">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isSelected = formData.category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, category: cat.value }))}
                    className={`flex items-center gap-2 p-3 rounded-xl border transition-all ${
                      isSelected 
                        ? cat.color + ' border-2' 
                        : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isSelected ? '' : 'text-slate-400'}`} />
                    <span className={`text-sm font-medium ${isSelected ? '' : 'text-slate-400'}`}>
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-slate-300">Descrição *</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Descreve a ocorrência em detalhe..."
              className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 min-h-[100px]"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-slate-300">Localização *</Label>
            <div className="flex gap-2">
              <Input
                value={formData.address}
                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                placeholder="Localização da ocorrência"
                className="flex-1 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
              />
              <Button
                type="button"
                variant="outline"
                onClick={getCurrentLocation}
                disabled={isLocating}
                className="border-slate-700 bg-slate-800 hover:bg-slate-700 text-white"
              >
                {isLocating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
              </Button>
            </div>
            {formData.latitude && (
              <p className="text-xs text-slate-500">
                📍 {formData.latitude.toFixed(4)}, {formData.longitude.toFixed(4)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-slate-300">Imagens/Vídeos (opcional, máx. 10)</Label>
            {imagePreviews.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {imagePreviews.map((preview, idx) => {
                  const file = imageFiles[idx];
                  const isVideo = file?.type?.startsWith('video/');
                  return (
                    <div key={idx} className="relative">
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
                        onClick={() => removeImage(idx)}
                        className="absolute top-1 right-1 p-1 bg-black/50 rounded-full hover:bg-black/70"
                      >
                        <X className="h-3 w-3 text-white" />
                      </button>
                    </div>
                  );
                })}
                {imagePreviews.length < 10 && (
                  <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-700 rounded-lg cursor-pointer hover:border-slate-600 transition-colors">
                    <Camera className="h-5 w-5 text-slate-500 mb-1" />
                    <span className="text-xs text-slate-500">+</span>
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
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-700 rounded-lg cursor-pointer hover:border-slate-600 transition-colors">
                <Camera className="h-6 w-6 text-slate-500 mb-1" />
                <span className="text-sm text-slate-500">Adicionar fotos/vídeos</span>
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

          <Button
            onClick={handleSubmit}
            disabled={!isValid || isSubmitting}
            className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
          >
            {isSubmitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              'Publicar Ocorrência'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
