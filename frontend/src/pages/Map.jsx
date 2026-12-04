import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Loader2,
  MapPin,
  Filter,
  Clock,
  X,
  Navigation,
  ArrowLeft,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTheme } from '@/contexts/ThemeContext';
import { getPosts } from '@/services/posts';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const PORTO_CENTER = [41.1579, -8.6291];

const createEventIcon = (selected) =>
  L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        width: 32px;
        height: 32px;
        border-radius: 9999px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid ${selected ? 'hsl(var(--primary))' : '#ea580c'};
        background: ${selected ? 'hsl(var(--primary))' : '#f97316'};
        color: white;
        font-size: 14px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.25);
      ">📍</div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -28],
  });

function ChangeMapView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom, { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

function EventListItem({ event, isSelected, onClick }) {
  const timeAgo = event.createdAt
    ? formatDistanceToNow(new Date(event.createdAt), { addSuffix: true, locale: pt })
    : '';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left p-3 rounded-lg transition-all border ${
        isSelected
          ? 'bg-primary/10 border-primary shadow-md'
          : 'border-border hover:border-primary/50 hover:bg-muted/50'
      }`}
    >
      <div className="flex gap-3">
        {event.image && (
          <img
            src={event.image}
            alt=""
            className="w-12 h-12 rounded-md object-cover flex-shrink-0"
          />
        )}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-foreground truncate">{event.title}</p>
          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
            <MapPin className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">{event.district || 'Localização'}</span>
          </div>
          {timeAgo && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
              <Clock className="h-3 w-3 flex-shrink-0" />
              <span>{timeAgo}</span>
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

function EventDetailPanel({ event, onClose }) {
  const timeAgo = event.createdAt
    ? formatDistanceToNow(new Date(event.createdAt), { addSuffix: true, locale: pt })
    : '';

  return (
    <div className="absolute inset-x-3 top-3 sm:inset-x-auto sm:right-6 sm:top-6 sm:w-96 max-h-[min(70vh,calc(100%-1.5rem))] bg-popover border border-border rounded-lg shadow-2xl overflow-hidden flex flex-col z-[1000]">
      <div className="bg-primary text-primary-foreground p-4 flex items-center justify-between">
        <h2 className="font-semibold">Detalhes</h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-primary-foreground hover:bg-primary/80"
          onClick={onClose}
          aria-label="Fechar detalhes"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {event.image && (
          <img
            src={event.image}
            alt=""
            className="w-full h-48 rounded-lg object-cover"
          />
        )}
        <h3 className="text-lg font-bold text-foreground">{event.title}</h3>
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="h-4 w-4 text-primary flex-shrink-0" />
            <span>{event.district || 'Localização'}</span>
          </div>
          {timeAgo && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4 text-primary flex-shrink-0" />
              <span>{timeAgo}</span>
            </div>
          )}
        </div>
        {event.description && (
          <p className="text-sm text-foreground leading-relaxed">{event.description}</p>
        )}
        {event.author && (
          <div className="pt-2 border-t border-border text-sm text-foreground">
            {event.author}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MapPage() {
  const { isDark } = useTheme();
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [mapCenter, setMapCenter] = useState(PORTO_CENTER);
  const [mapZoom, setMapZoom] = useState(12);
  const [filterType, setFilterType] = useState('all');
  const [userLocation, setUserLocation] = useState(null);
  const [loadError, setLoadError] = useState('');

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const { posts } = await getPosts({ limit: 100, sortBy: 'recent' });
      const mapped = (posts || [])
        .map((post) => {
          const media = post.mediaUrls || post.imageUrls || [];
          const image =
            (Array.isArray(media) && media[0]) ||
            post.imageUrl ||
            post.imageurl ||
            null;

          return {
            id: post.id || post.$id,
            type: 'post',
            category: post.category || 'other',
            title: post.title || 'Alerta',
            description: post.description || post.content || '',
            latitude: post.latitude != null ? Number(post.latitude) : null,
            longitude: post.longitude != null ? Number(post.longitude) : null,
            image,
            author: post.profiles?.username || post.username || null,
            createdAt: post.createdAt || post.$createdAt,
            district: post.district || '',
          };
        })
        .filter((event) => Number.isFinite(event.latitude) && Number.isFinite(event.longitude));

      setEvents(mapped);
    } catch (error) {
      console.error('Error loading events:', error);
      setLoadError('Não foi possível carregar os eventos.');
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next = [position.coords.latitude, position.coords.longitude];
        setUserLocation(next);
        setMapCenter(next);
        setMapZoom(13);
      },
      (error) => console.log('Location error:', error),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const filteredEvents = useMemo(() => {
    if (filterType === 'all' || filterType === 'posts') {
      return events;
    }
    if (filterType === 'avarias') {
      return events.filter((event) =>
        ['accident', 'condicionamentos', 'transito', 'roubados'].includes(event.category)
      );
    }
    return events;
  }, [events, filterType]);

  const selectEvent = (event) => {
    setSelectedEvent(event);
    setMapCenter([event.latitude, event.longitude]);
    setMapZoom(15);
  };

  const goToUserLocation = () => {
    if (!userLocation) return;
    setMapCenter(userLocation);
    setMapZoom(15);
  };

  const filterLabel =
    filterType === 'posts' ? 'Posts' : filterType === 'avarias' ? 'Avarias' : 'Todos';

  const userIcon = L.divIcon({
    className: 'user-marker',
    html: `
      <div style="
        width: 18px;
        height: 18px;
        background: #3b82f6;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 0 0 4px rgba(59,130,246,0.3);
      "></div>
    `,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-background overflow-hidden">
      <div className="bg-background/90 backdrop-blur-xl border-b border-border px-3 py-2 flex items-center justify-between gap-2 z-20 safe-area-top">
        <div className="flex items-center gap-2 min-w-0">
          <Button asChild variant="ghost" size="icon" className="h-9 w-9 flex-shrink-0">
            <Link to="/" aria-label="Voltar">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-lg font-bold text-foreground truncate">Mapa</h1>
        </div>
        <div className="flex items-center gap-2">
          {userLocation && (
            <Button
              variant="outline"
              size="icon"
              onClick={goToUserLocation}
              title="Minha localização"
              aria-label="Minha localização"
            >
              <Navigation className="h-4 w-4" />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Filter className="h-4 w-4" />
                <span className="hidden sm:inline text-xs">{filterLabel}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setFilterType('all')}>Todos os eventos</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterType('posts')}>Posts</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterType('avarias')}>Avarias</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          className="w-full h-full"
          zoomControl={false}
          style={{ height: '100%', zIndex: 0 }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url={
              isDark
                ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
                : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
            }
          />
          <ChangeMapView center={mapCenter} zoom={mapZoom} />
          {userLocation && (
            <Marker position={userLocation} icon={userIcon}>
              <Popup>A tua localização</Popup>
            </Marker>
          )}
          {filteredEvents.map((event) => (
            <Marker
              key={event.id}
              position={[event.latitude, event.longitude]}
              icon={createEventIcon(selectedEvent?.id === event.id)}
              eventHandlers={{
                click: () => selectEvent(event),
              }}
            >
              <Popup>
                <strong>{event.title}</strong>
                {event.district ? <><br />{event.district}</> : null}
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {isLoading && (
          <div className="absolute inset-0 bg-background/40 flex items-center justify-center z-[500]">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {selectedEvent && (
          <EventDetailPanel event={selectedEvent} onClose={() => setSelectedEvent(null)} />
        )}

        <div className="absolute left-3 right-3 bottom-3 sm:left-6 sm:right-auto sm:bottom-6 sm:w-80 max-h-[40vh] sm:max-h-96 bg-popover border border-border rounded-lg shadow-2xl overflow-hidden flex flex-col z-[900]">
          <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
            <h3 className="font-semibold text-sm sm:text-base">Eventos Próximos</h3>
            <span className="text-sm bg-primary-foreground/20 px-2 py-1 rounded">
              {filteredEvents.length}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 p-3">
            {isLoading ? (
              <div className="flex justify-center items-center h-24">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
            ) : loadError ? (
              <div className="text-center text-sm py-6 space-y-3">
                <p className="text-muted-foreground">{loadError}</p>
                <Button size="sm" variant="outline" onClick={loadEvents}>
                  Tentar novamente
                </Button>
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="text-center text-muted-foreground text-sm py-8">
                <MapPin className="h-8 w-8 mx-auto mb-2 opacity-50" />
                Nenhum evento nesta área
              </div>
            ) : (
              filteredEvents.slice(0, 8).map((event) => (
                <EventListItem
                  key={event.id}
                  event={event}
                  isSelected={selectedEvent?.id === event.id}
                  onClick={() => selectEvent(event)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
