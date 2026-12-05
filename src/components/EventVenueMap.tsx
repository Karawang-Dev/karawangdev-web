import React, { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';

export interface VenueCoords {
  latitude: number | null;
  longitude: number | null;
  maps_url?: string | null;
  location: string;
  venue_address?: string | null;
}

export function buildVenueMapsUrl(venue: VenueCoords): string {
  if (venue.maps_url) return venue.maps_url;
  if (venue.latitude !== null && venue.longitude !== null) {
    return `https://www.google.com/maps/search/?api=1&query=${venue.latitude},${venue.longitude}`;
  }
  const query = [venue.location, venue.venue_address, 'Karawang'].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

interface EventVenueMapProps {
  latitude: number | null;
  longitude: number | null;
  title: string;
  location: string;
  venueAddress?: string | null;
  mapsUrl?: string | null;
  heightClass?: string;
  interactivePicker?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
}

const DEFAULT_KARAWANG_CENTER: [number, number] = [-6.3228, 107.2985];

export default function EventVenueMap({
  latitude,
  longitude,
  title,
  location,
  venueAddress,
  mapsUrl,
  heightClass = 'h-60',
  interactivePicker = false,
  onPickLocation,
}: EventVenueMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const markerRef = useRef<import('leaflet').Marker | null>(null);
  const tileLayerRef = useRef<import('leaflet').Layer | null>(null);

  const createVenueBasemapLayer = (L: typeof import('leaflet'), dark: boolean): import('leaflet').Layer => {
    if (dark) {
      return L.layerGroup([
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
          maxNativeZoom: 16,
          maxZoom: 19,
          attribution: '&copy; Esri',
        }),
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
          maxNativeZoom: 16,
          maxZoom: 19,
        }),
      ]);
    }
    return L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      maxNativeZoom: 17,
      maxZoom: 19,
      attribution: '&copy; Esri &amp; Contributors',
    });
  };

  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  const hasCoords = latitude !== null && longitude !== null && Number.isFinite(latitude) && Number.isFinite(longitude);
  const center: [number, number] = hasCoords
    ? [Number(latitude), Number(longitude)]
    : DEFAULT_KARAWANG_CENTER;

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!hasCoords && !interactivePicker) return;

    let cancelled = false;

    async function initMap() {
      const leafletMod = await import('leaflet');
      const L = leafletMod.default;
      if (cancelled || !containerRef.current) return;

      if (!mapRef.current) {
        const map = L.map(containerRef.current, {
          center,
          zoom: hasCoords ? 15 : 13,
          scrollWheelZoom: false,
          attributionControl: true,
        });

        const layer = createVenueBasemapLayer(L, isDark).addTo(map);

        mapRef.current = map;
        tileLayerRef.current = layer;

        if (interactivePicker && onPickLocation) {
          map.on('click', (e: import('leaflet').LeafletMouseEvent) => {
            onPickLocation(
              Number(e.latlng.lat.toFixed(6)),
              Number(e.latlng.lng.toFixed(6))
            );
          });
        }
      }

      const map = mapRef.current;
      if (!map) return;

      const pinIcon = L.divIcon({
        className: 'kd-venue-pin',
        html: `<div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
          <span style="position:absolute;inset:-4px;border-radius:9999px;background:rgba(16,185,129,0.28);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
          <span style="position:relative;width:14px;height:14px;border-radius:9999px;background:#10b981;border:2.5px solid #ffffff;box-shadow:0 2px 10px rgba(0,0,0,0.45);"></span>
        </div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        popupAnchor: [0, -14],
      });

      if (hasCoords) {
        if (!markerRef.current) {
          markerRef.current = L.marker(center, { icon: pinIcon }).addTo(map);
        } else {
          markerRef.current.setLatLng(center);
        }
        const safePopup = `<div style="font-family:ui-monospace,monospace;font-size:11px;line-height:1.4;">
          <strong style="display:block;font-size:12px;">${location.replace(/</g, '&lt;')}</strong>
          ${venueAddress ? `<span>${venueAddress.replace(/</g, '&lt;')}</span>` : ''}
        </div>`;
        markerRef.current.bindPopup(safePopup);
        map.setView(center, Math.max(map.getZoom(), 14));
      } else if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }

      setTimeout(() => map.invalidateSize(), 120);
    }

    void initMap();

    return () => {
      cancelled = true;
    };
  }, [center[0], center[1], hasCoords, interactivePicker, location, venueAddress]);

  useEffect(() => {
    let cancelled = false;
    async function swapTileTheme() {
      if (!mapRef.current || !tileLayerRef.current) return;
      const L = (await import('leaflet')).default;
      if (cancelled || !mapRef.current) return;
      tileLayerRef.current.remove();
      tileLayerRef.current = createVenueBasemapLayer(L, isDark).addTo(mapRef.current);
    }
    void swapTileTheme();
    return () => {
      cancelled = true;
    };
  }, [isDark]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
        tileLayerRef.current = null;
      }
    };
  }, []);

  if (!hasCoords && !interactivePicker) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 text-xs dark:border-white/10 dark:bg-zinc-900/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <div>
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">{location}</p>
              {venueAddress && <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">{venueAddress}</p>}
            </div>
          </div>
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <Navigation className="h-3 w-3" />
              Buka Maps
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    );
  }

  const resolvedMapsUrl = buildVenueMapsUrl({
    latitude,
    longitude,
    maps_url: mapsUrl,
    location,
    venue_address: venueAddress,
  });

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-white/10 dark:bg-zinc-950">
      <div
        ref={containerRef}
        className={`relative z-0 w-full ${heightClass}`}
        aria-label={`Peta lokasi ${title} di ${location}`}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-white/95 px-3.5 py-2.5 text-[11px] dark:border-white/10 dark:bg-zinc-950/90">
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono font-semibold text-zinc-900 dark:text-zinc-100">
            {location}
          </p>
          {venueAddress ? (
            <p className="truncate text-zinc-500 dark:text-zinc-400">{venueAddress}</p>
          ) : (
            hasCoords && (
              <p className="font-mono text-[10px] text-zinc-500">
                {latitude?.toFixed(4)}, {longitude?.toFixed(4)}
              </p>
            )
          )}
        </div>
        {!interactivePicker && (
          <a
            href={resolvedMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
          >
            <Navigation className="h-3 w-3" />
            Rute Google Maps
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </div>
  );
}
