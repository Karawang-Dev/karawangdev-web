import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Factory, Layers, MapPin, Sprout, Terminal } from 'lucide-react';
import { BorderBeam } from './magicui/border-beam';
import { Badge } from './ui/badge';

interface KarawangMapProps {
  memberCount: number;
  projectCount: number;
}

type ZoneId = 'all' | 'sawah' | 'industri' | 'kota';

interface ZoneInfo {
  id: Exclude<ZoneId, 'all'>;
  label: string;
  tag: string;
  coords: string;
  lat: number;
  lng: number;
  zoom: number;
  pitch: number;
  bearing: number;
  color: string;
  title: string;
  desc: string;
  highlights: string[];
}

const ZONES: ZoneInfo[] = [
  {
    id: 'sawah',
    label: 'Lumbung Padi',
    tag: 'AGRI-TECH // UTARA',
    coords: '-6.178°S 107.302°E',
    lat: -6.178,
    lng: 107.302,
    zoom: 12.6,
    pitch: 64,
    bearing: 18,
    color: '#10b981',
    title: 'Zona Persawahan Utara',
    desc: 'Hamparan sawah Rengasdengklok, Rawamerta, hingga Cilamaya—identitas asli Karawang sebagai lumbung padi nasional yang menginspirasi solusi agri-tech lokal.',
    highlights: ['Rengasdengklok', 'Rawamerta', 'Cilamaya'],
  },
  {
    id: 'kota',
    label: 'Kota & Kampus',
    tag: 'COMMUNITY HUB // TENGAH',
    coords: '-6.322°S 107.306°E',
    lat: -6.322,
    lng: 107.306,
    zoom: 14.2,
    pitch: 66,
    bearing: -24,
    color: '#22d3ee',
    title: 'Pusat Kota & Ekosistem Kampus',
    desc: 'Titik temu engineer, mahasiswa IT Unsika & kampus lokal, serta lokasi meetup rutin KarawangDev.',
    highlights: ['Karawang Barat', 'Unsika', 'Galuh Mas'],
  },
  {
    id: 'industri',
    label: 'Kawasan Industri',
    tag: 'MANUFACTURING // SELATAN',
    coords: '-6.372°S 107.288°E',
    lat: -6.372,
    lng: 107.288,
    zoom: 13.4,
    pitch: 65,
    bearing: 32,
    color: '#f59e0b',
    title: 'Sabuk Industri & Otomasi',
    desc: 'Koridor KIIC, Suryacipta, dan KIM—tempat ribuan engineer perangkat lunak, IoT, dan otomasi industri berkarya setiap hari.',
    highlights: ['KIIC', 'Suryacipta', 'Kawasan KIM'],
  },
];

export default function KarawangMap({ memberCount, projectCount }: KarawangMapProps) {
  const [activeZone, setActiveZone] = useState<ZoneId>('all');
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const isInteractingRef = useRef(false);

  const selectedZone = ZONES.find((z) => z.id === activeZone) || ZONES[1];

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapRef.current) return;

    const map = new maplibregl.Map({
      container: el,
      style: 'https://tiles.openfreemap.org/styles/dark',
      center: [107.31, -6.28],
      zoom: 10.6,
      pitch: 62,
      bearing: -20,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');

    map.on('mousedown', () => (isInteractingRef.current = true));
    map.on('touchstart', () => (isInteractingRef.current = true));
    map.on('wheel', () => (isInteractingRef.current = true));

    map.on('load', () => {
      // Load real Kabupaten Karawang OpenStreetMap GeoJSON boundary
      map.addSource('karawang-boundary', {
        type: 'geojson',
        data: '/karawang.geojson',
      });

      map.addLayer({
        id: 'karawang-fill',
        type: 'fill',
        source: 'karawang-boundary',
        paint: {
          'fill-color': '#10b981',
          'fill-opacity': 0.08,
        },
      });

      map.addLayer({
        id: 'karawang-outline',
        type: 'line',
        source: 'karawang-boundary',
        paint: {
          'line-color': '#10b981',
          'line-width': 2.5,
          'line-opacity': 0.85,
        },
      });

      // Add 3D extruded buildings if building source exists in style
      const layers = (map.getStyle().layers || []) as Array<{
        id?: string;
        'source-layer'?: string;
        source?: string;
      }>;
      const buildingLayer = layers.find((l) => l.id === 'building' || l['source-layer'] === 'building');
      if (buildingLayer?.source) {
        try {
          map.addLayer({
            id: 'krw-3d-buildings',
            source: buildingLayer.source,
            'source-layer': 'building',
            type: 'fill-extrusion',
            minzoom: 13,
            paint: {
              'fill-extrusion-color': '#18181b',
              'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 12],
              'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': 0.75,
            },
          });
        } catch {
          // Skip if style doesn't expose extrusion attributes
        }
      }
    });

    // Add interactive floating 3D markers
    ZONES.forEach((zone) => {
      const markerEl = document.createElement('button');
      markerEl.type = 'button';
      markerEl.className = 'flex items-center gap-1.5 cursor-pointer';
      markerEl.innerHTML = `
        <span style="width:12px;height:12px;border-radius:9999px;background:${zone.color};box-shadow:0 0 14px ${zone.color};border:2px solid #09090b;"></span>
        <span style="background:rgba(9,9,11,0.9);border:1px solid rgba(255,255,255,0.16);color:#f4f4f5;padding:3px 9px;border-radius:9999px;font-family:monospace;font-size:10px;font-weight:700;backdrop-filter:blur(8px);">${zone.label}</span>
      `;
      markerEl.addEventListener('click', () => {
        isInteractingRef.current = true;
        setActiveZone(zone.id);
      });

      new maplibregl.Marker({ element: markerEl })
        .setLngLat([zone.lng, zone.lat])
        .addTo(map);
    });

    // Gentle auto-orbit flying camera until user interacts
    let animId = 0;
    const orbit = () => {
      if (!isInteractingRef.current && mapRef.current) {
        mapRef.current.rotateTo((mapRef.current.getBearing() + 0.08) % 360, { duration: 0 });
      }
      animId = requestAnimationFrame(orbit);
    };
    animId = requestAnimationFrame(orbit);

    mapRef.current = map;

    return () => {
      cancelAnimationFrame(animId);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Fly 3D camera smoothly when selecting zones
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (activeZone === 'all') {
      isInteractingRef.current = false;
      map.flyTo({
        center: [107.31, -6.28],
        zoom: 10.6,
        pitch: 62,
        bearing: -20,
        speed: 0.9,
      });
    } else {
      const z = ZONES.find((item) => item.id === activeZone);
      if (z) {
        isInteractingRef.current = true;
        map.flyTo({
          center: [z.lng, z.lat],
          zoom: z.zoom,
          pitch: z.pitch,
          bearing: z.bearing,
          speed: 0.85,
          curve: 1.4,
        });
      }
    }
  }, [activeZone]);

  return (
    <section id="peta-karawang" className="relative border-b border-white/10 bg-[#050507] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">
              01 // 3D AERIAL MAP
            </p>
            <h2 className="mt-2 text-3xl font-black uppercase tracking-tight text-zinc-50 sm:text-5xl">
              Peta Karawang<span className="text-emerald-400">.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-400">
              Peta 3D perspektif terbang di atas Kabupaten Karawang—pilih zona untuk menerbangkan kamera ke persawahan utara, pusat kota, atau kawasan industri.
            </p>
          </div>

          {/* Interactive Layer Switcher */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveZone('all')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase transition-all ${
                activeZone === 'all'
                  ? 'bg-zinc-50 text-zinc-950'
                  : 'border border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Orbit 3D
            </button>
            <button
              type="button"
              onClick={() => setActiveZone('sawah')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase transition-all ${
                activeZone === 'sawah'
                  ? 'bg-emerald-400 text-zinc-950'
                  : 'border border-white/10 bg-zinc-950 text-zinc-400 hover:border-emerald-400/40 hover:text-emerald-300'
              }`}
            >
              <Sprout className="h-3.5 w-3.5" />
              Sawah
            </button>
            <button
              type="button"
              onClick={() => setActiveZone('kota')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase transition-all ${
                activeZone === 'kota'
                  ? 'bg-cyan-400 text-zinc-950'
                  : 'border border-white/10 bg-zinc-950 text-zinc-400 hover:border-cyan-400/40 hover:text-cyan-300'
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              Kota &amp; Tech
            </button>
            <button
              type="button"
              onClick={() => setActiveZone('industri')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase transition-all ${
                activeZone === 'industri'
                  ? 'bg-amber-400 text-zinc-950'
                  : 'border border-white/10 bg-zinc-950 text-zinc-400 hover:border-amber-400/40 hover:text-amber-300'
              }`}
            >
              <Factory className="h-3.5 w-3.5" />
              Industri
            </button>
          </div>
        </div>

        {/* 3D Map + Inspector Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* MapLibre 3D Perspective Map */}
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0e] lg:col-span-7">
            <div className="flex items-center justify-between border-b border-white/10 bg-zinc-950/90 px-4 py-2.5 font-mono text-[11px] text-zinc-400">
              <span>MAPLIBRE 3D // PITCH 62° AERIAL VIEW</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-400" />
                3D FLYOVER
              </span>
            </div>
            <div ref={mapContainerRef} className="h-[380px] w-full sm:h-[440px]" />
          </div>

          {/* Right Side: Interactive Zone Inspector + Live Telemetry */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d12] p-6 lg:col-span-5">
            <BorderBeam size={110} duration={9} />

            <div>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="emerald">{selectedZone.tag}</Badge>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                  <MapPin className="h-3 w-3 text-emerald-400" />
                  {selectedZone.coords}
                </span>
              </div>

              <h3 className="mt-5 text-2xl font-black tracking-tight text-zinc-50">
                {selectedZone.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                {selectedZone.desc}
              </p>

              <div className="mt-6">
                <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                  Titik Wilayah
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {selectedZone.highlights.map((item) => (
                    <span
                      key={item}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 font-mono text-xs text-zinc-200"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
              <div className="rounded-xl border border-white/10 bg-black/40 p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Builder Lokal</p>
                <p className="mt-1 font-mono text-xl font-bold text-zinc-50">{memberCount}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/40 p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Karya Terbuka</p>
                <p className="mt-1 font-mono text-xl font-bold text-emerald-400">{projectCount}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
