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
import { createPost } from '@/services/appwritePosts';
import AlertModal from '@/components/common/AlertModal';

const categories = [
  { value: 'stop', label: 'Operação STOP', icon: Shield, color: 'text-red-400 bg-red-500/20 border-red-500/30' },
  { value: 'accident', label: 'Acidente', icon: AlertTriangle, color: 'text-orange-400 bg-orange-500/20 border-orange-500/30' },
  { value: 'roubados', label: 'Veículo Roubado', icon: Car, color: 'text-purple-400 bg-purple-500/20 border-purple-500/30' },
  { value: 'condicionamentos', label: 'Trânsito', icon: Construction, color: 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30' },
  { value: 'other', label: 'Outro', icon: MoreHorizontal, color: 'text-slate-400 bg-slate-500/20 border-slate-500/30' },
];

// Geoapify autocomplete configuration
// Ideally use VITE_GEOAPIFY_API_KEY from .env; fallback to provided key
const GEOAPIFY_API_KEY = import.meta.env.VITE_GEOAPIFY_API_KEY || '273af956b97f4854b9152c3f35796a3a';

export default function CreatePostModal({ open, onClose, onSuccess, user }) {
  const [formData, setFormData] = useState({
    category: '',
    description: '',
    address: '',
    latitude: null,
    longitude: null,
    district: '',
  });
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '', type: 'info' });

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
      setLocationSuggestions([]);
    }
  }, [open]);

  // Autocomplete location suggestions using Geoapify
  useEffect(() => {
    if (!open) {
      setLocationSuggestions([]);
      return;
    }

    const query = (formData.address || '').trim();
    if (!query || query.length < 3) {
      setLocationSuggestions([]);
      return;
    }

    if (!GEOAPIFY_API_KEY) {
      return;
    }

    let timeoutId = null;

    timeoutId = setTimeout(async () => {
      try {
        setIsSearchingLocation(true);
        const url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(
          query
        )}&limit=5&lang=pt&filter=countrycode:pt&apiKey=${GEOAPIFY_API_KEY}`;

        const response = await fetch(url);
        if (!response.ok) {
          console.error('Error fetching location suggestions:', response.status, response.statusText);
          setLocationSuggestions([]);
          return;
        }

        const data = await response.json();
        setLocationSuggestions(Array.isArray(data.features) ? data.features : []);
      } catch (error) {
        console.error('Error fetching location suggestions:', error);
        setLocationSuggestions([]);
      } finally {
        setIsSearchingLocation(false);
      }
    }, 400); // debounce

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [formData.address, open]);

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
      }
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
      const result = await createPost({
        title: formData.description?.substring(0, 100) || formData.category || 'Novo Post',
        description: formData.description || '',
        category: formData.category,
        district: formData.district || '',
        latitude: formData.latitude,
        longitude: formData.longitude,
        address: formData.address || ''
      }, imageFiles);

      if (result.success) {
        if (onSuccess) onSuccess();
        onClose();
      } else {
        setAlertModal({ 
          open: true, 
          title: 'Erro', 
          message: result.error?.message || 'Erro ao criar publicação. Tenta novamente.', 
          type: 'error' 
        });
      }
    } catch (error) {
      console.error('Error creating post:', error);
      setAlertModal({ open: true, title: 'Erro', message: 'Erro ao criar publicação. Tenta novamente.', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isValid = formData.category && formData.description && formData.latitude && formData.longitude;

  return (
    <>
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
            <div className="flex flex-col gap-1">
              <div className="flex gap-2">
                <Input
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Começa a escrever para sugerir locais..."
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
              {/* Location suggestions */}
              {locationSuggestions.length > 0 && (
                <div className="mt-1 rounded-lg border border-slate-700 bg-slate-900/95 max-h-56 overflow-auto shadow-lg z-50">
                  {locationSuggestions.map((item) => {
                    const props = item.properties || {};
                    const label =
                      props.formatted ||
                      [props.address_line1, props.address_line2].filter(Boolean).join(', ') ||
                      props.city ||
                      props.name ||
                      '';
                    const district = props.state || props.county || props.city || '';
                    const lat = props.lat;
                    const lon = props.lon;

                    if (!label || typeof lat !== 'number' || typeof lon !== 'number') {
                      return null;
                    }

                    return (
                      <button
                        key={item.place_id || `${lat}-${lon}-${label}`}
                        type="button"
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            address: label,
                            latitude: lat,
                            longitude: lon,
                            district: district || prev.district
                          }));
                          setLocationSuggestions([]);
                        }}
                        className="w-full text-left px-3 py-2 text-xs sm:text-sm hover:bg-slate-800/70 border-b border-slate-800 last:border-b-0"
                      >
                        <div className="text-slate-100 line-clamp-1">{label}</div>
                        {(district || props.city) && (
                          <div className="text-slate-400 text-[11px] line-clamp-1">
                            {district || props.city}
                          </div>
                        )}
                      </button>
                    );
                  })}
                  {isSearchingLocation && (
                    <div className="flex items-center gap-2 px-3 py-2 text-xs text-slate-400">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>A procurar locais...</span>
                    </div>
                  )}
                </div>
              )}
            </div>
            {formData.latitude && (
              <p className="text-xs text-slate-500">
                📍 {formData.latitude.toFixed(4)}, {formData.longitude.toFixed(4)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-slate-300">Imagens/Vídeos (opcional, máx. 5 fotos e 2 vídeos)</Label>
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
                {(() => {
                  const imageCount = imageFiles.filter(f => f.type.startsWith('image/')).length;
                  const videoCount = imageFiles.filter(f => f.type.startsWith('video/')).length;
                  const canAddMore = imageCount < 5 || videoCount < 2;
                  return canAddMore;
                })() && (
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
