import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { useTheme } from '@/contexts/ThemeContext';
import { Badge } from "@/components/ui/badge";
import { 
  Shield, 
  AlertTriangle, 
  Car, 
  Radio, 
  Construction, 
  MoreHorizontal,
  Navigation,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Clock
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';
import L from 'leaflet';

// Fix Leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const categoryConfig = {
  stop: { icon: Shield, color: '#ef4444', label: 'Operação STOP' },
  accident: { icon: AlertTriangle, color: 'hsl(var(--primary))', label: 'Acidente' },
  roubados: { icon: Car, color: '#a855f7', label: 'Veículo Roubado' },
  condicionamentos: { icon: Construction, color: '#eab308', label: 'Trânsito' },
  transito: { icon: Construction, color: '#eab308', label: 'Trânsito' },
  other: { icon: MoreHorizontal, color: '#64748b', label: 'Outro' },
};

const createCustomIcon = (category) => {
  const config = categoryConfig[category] || categoryConfig.other;
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        width: 36px;
        height: 36px;
        background: ${config.color};
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px ${config.color}66;
        border: 3px solid white;
      ">
        <div style="
          transform: rotate(45deg);
          color: white;
          font-size: 16px;
        ">●</div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
  });
};

function ChangeMapView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 15, { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

function LocationMarker({ userLocation }) {
  if (!userLocation) return null;
  
  const userIcon = L.divIcon({
    className: 'user-marker',
    html: `
      <div style="
        width: 20px;
        height: 20px;
        background: hsl(var(--primary));
        border-radius: 50%;
        border: 4px solid white;
        box-shadow: 0 0 0 4px hsl(var(--primary) / 0.3), 0 4px 12px rgba(0,0,0,0.3);
      "></div>
    `,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });

  return <Marker position={userLocation} icon={userIcon} />;
}

export default function MapView({ posts, selectedPost, onSelectPost, userLocation, reactions }) {
  const { isDark } = useTheme();
  const [mapCenter, setMapCenter] = useState([39.5, -8.0]);
  const [mapZoom, setMapZoom] = useState(7);

  useEffect(() => {
    if (selectedPost) {
      setMapCenter([selectedPost.latitude, selectedPost.longitude]);
      setMapZoom(15);
    } else if (userLocation) {
      setMapCenter(userLocation);
      setMapZoom(13);
    }
  }, [selectedPost, userLocation]);

  const goToUserLocation = () => {
    if (userLocation) {
      setMapCenter(userLocation);
      setMapZoom(15);
    }
  };

  const postsWithLocation = posts.filter(p => p.latitude && p.longitude);

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        className="w-full h-full"
        zoomControl={false}
        style={{ height: '100%', zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap &copy; CARTO'
          url={
            isDark
              ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          }
        />
        
        <ChangeMapView center={mapCenter} zoom={mapZoom} />
        <LocationMarker userLocation={userLocation} />

        {postsWithLocation.map((post) => {
          const config = categoryConfig[post.category] || categoryConfig.other;
          const timeAgo = (post.createdAt || post.$createdAt)
            ? formatDistanceToNow(new Date(post.createdAt || post.$createdAt), { addSuffix: true, locale: pt })
            : '';
          const postId = post.id || post.$id;
          const postReactions = reactions?.[postId] || { counts: { like: 0, dislike: 0 } };

          return (
            <Marker
              key={postId}
              position={[post.latitude, post.longitude]}
              icon={createCustomIcon(post.category)}
              eventHandlers={{
                click: () => onSelectPost && onSelectPost(post),
              }}
            >
              <Popup className="custom-popup" maxWidth={300}>
                <div className="p-2 min-w-[200px] bg-card text-card-foreground border border-border rounded-lg">
                  <Badge 
                    className="mb-2 text-xs"
                    style={{ 
                      backgroundColor: `${config.color}20`,
                      borderColor: `${config.color}50`,
                      color: config.color,
                      border: `1px solid ${config.color}50`
                    }}
                  >
                    {config.label}
                  </Badge>
                  <h3 className="font-semibold text-sm mb-1 text-card-foreground">{config.label} em {post.address?.split(',')[0] || 'Localização'}</h3>
                  <p className="text-xs text-muted-foreground mb-2">{post.description}</p>
                  
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
                    <span className="flex items-center gap-1">
                      <ThumbsUp className="h-3 w-3" /> {postReactions.counts?.like || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <ThumbsDown className="h-3 w-3" /> {postReactions.counts?.dislike || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle className="h-3 w-3" /> {post.commentsCount || 0}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{timeAgo}</span>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {userLocation && (
        <button
          type="button"
          onClick={goToUserLocation}
          aria-label="Centrar na minha localização"
          title="Centrar na minha localização"
          className="absolute bottom-24 right-4 sm:bottom-28 sm:right-6 z-[1000] inline-flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-lg hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Navigation className="h-5 w-5" />
        </button>
      )}

      <div className="absolute top-4 right-4 z-[1000] bg-card/90 backdrop-blur-sm rounded-xl p-3 border border-border">
        <p className="text-xs text-muted-foreground mb-2 font-medium">Legenda</p>
        <div className="space-y-1.5">
          {Object.entries(categoryConfig).filter(([key]) => key !== 'transito').map(([key, { label, color }]) => (
            <div key={key} className="flex items-center gap-2">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: color }}
              />
              <span className="text-xs text-foreground">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
