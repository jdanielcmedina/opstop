import React, { useState, useEffect } from 'react';
import { MapPin, AlertCircle, Navigation, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { detectUserDistrict } from '@/utils/geocoding';
import { fetchAds } from '@/services/ads';
import AdCard from '@/components/ads/AdCard';
import SiteFooter from '@/components/common/SiteFooter';

const DISTRICTS = [
  'Aveiro', 'Beja', 'Braga', 'Bragança', 'Castelo Branco', 'Coimbra',
  'Évora', 'Faro', 'Guarda', 'Leiria', 'Lisboa', 'Portalegre',
  'Porto', 'Santarém', 'Setúbal', 'Viana do Castelo', 'Vila Real', 'Viseu', 'Açores', 'Madeira'
].sort();

export default function Sidebar({ selectedDistricts = [], onDistrictsChange, hideAds = false }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [detectedDistrict, setDetectedDistrict] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [sidebarAds, setSidebarAds] = useState([]);

  useEffect(() => {
    // Auto-detect district on mount if no districts selected
    if (selectedDistricts.length === 0 && !detectedDistrict) {
      detectDistrict();
    }
  }, []);

  useEffect(() => {
    if (hideAds) {
      setSidebarAds([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const ads = await fetchAds({ placement: 'sidebar', districts: selectedDistricts, limit: 3 });
        if (!cancelled) setSidebarAds(ads);
      } catch {
        if (!cancelled) setSidebarAds([]);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedDistricts, hideAds]);

  const detectDistrict = async () => {
    setIsDetecting(true);
    try {
      const district = await detectUserDistrict();
      if (district && !selectedDistricts.includes(district)) {
        setDetectedDistrict(district);
      }
    } catch (error) {
      console.error('Error detecting district:', error);
    } finally {
      setIsDetecting(false);
    }
  };

  const handleToggleDistrict = (district) => {
    if (onDistrictsChange) {
      if (selectedDistricts.includes(district)) {
        onDistrictsChange(selectedDistricts.filter(d => d !== district));
      } else if (selectedDistricts.length < 3) {
        onDistrictsChange([...selectedDistricts, district]);
        // Clear detected district if it was added
        if (detectedDistrict === district) {
          setDetectedDistrict(null);
        }
      }
    }
  };

  const handleAddDetectedDistrict = () => {
    if (detectedDistrict && selectedDistricts.length < 3 && !selectedDistricts.includes(detectedDistrict)) {
      handleToggleDistrict(detectedDistrict);
    }
  };

  const filteredDistricts = DISTRICTS.filter(d =>
    d.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isMaxSelected = selectedDistricts.length >= 3;
  const showDetectedDistrict = detectedDistrict && !selectedDistricts.includes(detectedDistrict) && !isMaxSelected;

  return (
    <aside className="w-[340px] xl:w-[360px] flex-shrink-0 space-y-4 sticky top-20 self-start max-h-[calc(100vh-5rem)] overflow-y-auto scrollbar-hide">
      {/* Concelhos Widget */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Concelhos
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* GPS Detection Banner */}
          {showDetectedDistrict && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-primary/10 border border-primary/30 rounded-lg p-3 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <Navigation className="h-4 w-4 text-primary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground">Detetado: {detectedDistrict}</p>
                  <p className="text-xs text-muted-foreground truncate">Adicionar ao ecrã</p>
                </div>
              </div>
              <Button
                onClick={handleAddDetectedDistrict}
                size="sm"
                className="h-7 px-3 text-xs bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                Adicionar
              </Button>
            </motion.div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Procurar concelho..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-4 py-2.5 text-sm bg-muted/50 border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-colors"
            />
            <Button
              onClick={detectDistrict}
              disabled={isDetecting || isMaxSelected}
              size="icon"
              variant="outline"
              className="flex-shrink-0"
              title="Detetar concelho via GPS"
            >
              {isDetecting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Navigation className="h-4 w-4" />
              )}
            </Button>
          </div>

          <div className="max-h-60 overflow-y-auto space-y-1 scrollbar-hide pr-1">
            {filteredDistricts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Nenhum concelho encontrado</p>
            ) : (
              filteredDistricts.map((district) => {
                const isSelected = selectedDistricts.includes(district);
                const isDetected = detectedDistrict === district;
                return (
                  <motion.button
                    key={district}
                    onClick={() => handleToggleDistrict(district)}
                    disabled={isMaxSelected && !isSelected}
                    initial={false}
                    animate={{
                      backgroundColor: isSelected ? 'hsl(var(--primary) / 0.15)' : 'transparent',
                      color: isSelected ? 'hsl(var(--primary))' : undefined
                    }}
                    whileHover={!isMaxSelected || isSelected ? { scale: 1.02 } : {}}
                    whileTap={{ scale: 0.98 }}
                    className={`
                      w-full text-left px-3 py-2 rounded-lg text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 flex items-center gap-2
                      ${
                        isSelected
                          ? 'bg-primary/20 text-primary font-semibold'
                          : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed'
                      }
                    `}
                  >
                    <span className="flex-1">{district}</span>
                    {isDetected && !isSelected && (
                      <Navigation className="h-3 w-3 text-primary flex-shrink-0" />
                    )}
                  </motion.button>
                );
              })
            )}
          </div>

          <AnimatePresence>
            {isMaxSelected && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-2 text-xs text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                  <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                  <span>Limite de 3 concelhos atingido</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-xs text-muted-foreground text-center pt-2 border-t border-border">
            {selectedDistricts.length}/3 concelhos selecionados
          </p>
        </CardContent>
      </Card>

      {/* Publicidade */}
      <div className="space-y-3">
        {sidebarAds.length > 0 ? (
          sidebarAds.map((ad) => <AdCard key={ad.id} ad={ad} compact />)
        ) : (
          <Card className="bg-card border-border min-h-[160px] flex flex-col items-center justify-center">
            <CardContent className="py-8 text-center space-y-2">
              <p className="text-[10px] font-extrabold text-muted-foreground tracking-widest uppercase">
                PUBLICIDADE
              </p>
              <p className="text-xs text-muted-foreground">Espaço publicitário disponível</p>
            </CardContent>
          </Card>
        )}
      </div>

      <SiteFooter className="rounded-2xl border border-border overflow-hidden" />
    </aside>
  );
}
