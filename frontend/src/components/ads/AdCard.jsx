import React, { useEffect, useRef } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import { trackAd } from '@/services/ads';
import { API_BASE_URL } from '@/config/api';

function resolveImage(url) {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
}

export default function AdCard({ ad, compact = false }) {
  const seen = useRef(false);
  const id = ad?.id;
  const image = resolveImage(ad?.imageUrl || ad?.image_url);
  const href = ad?.targetUrl || ad?.linkUrl || ad?.link || '#';
  const title = ad?.title || 'Patrocinado';
  const body = ad?.body || ad?.description || '';

  useEffect(() => {
    if (!id || seen.current) return;
    seen.current = true;
    trackAd(id, 'impression');
  }, [id]);

  const onClick = () => {
    if (id) trackAd(id, 'click');
  };

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onClick={onClick}
      className={`block rounded-2xl border border-border/60 bg-card overflow-hidden hover:border-primary/40 transition-colors ${
        compact ? 'p-3' : ''
      }`}
    >
      <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted-foreground ${compact ? 'mb-2' : 'px-3 pt-3'}`}>
        <Megaphone className="h-3 w-3" />
        Publicidade
      </div>
      {image && (
        <div className={compact ? 'rounded-xl overflow-hidden mb-2' : 'mt-2'}>
          <img
            src={image}
            alt={title}
            className={`w-full object-cover ${compact ? 'h-28' : 'h-40 sm:h-48'}`}
            loading="lazy"
          />
        </div>
      )}
      <div className={compact ? 'space-y-1' : 'p-3 space-y-1'}>
        <div className="flex items-start justify-between gap-2">
          <h3 className={`font-semibold text-foreground ${compact ? 'text-sm' : 'text-base'}`}>{title}</h3>
          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
        </div>
        {body ? <p className="text-xs text-muted-foreground line-clamp-2">{body}</p> : null}
      </div>
    </a>
  );
}
