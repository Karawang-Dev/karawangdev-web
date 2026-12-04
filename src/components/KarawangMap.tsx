import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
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
  radiusMeters: number;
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
    zoom: 12,
    radiusMeters: 5200,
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
    zoom: 13,
    radiusMeters: 3000,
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
    zoom: 12,
    radiusMeters: 4200,
    color: '#f59e0b',
    title: 'Sabuk Industri & Otomasi',
    desc: 'Koridor KIIC, Suryacipta, dan KIM—tempat ribuan engineer perangkat lunak, IoT, dan otomasi industri berkarya setiap hari.',
    highlights: ['KIIC', 'Suryacipta', 'Kawasan KIM'],
  },
];

export default function KarawangMap({ memberCount, projectCount }: KarawangMapProps) {
  const [activeZone, setActiveZone] = useState<ZoneId>('all');
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const selectedZone = ZONES.find((z) => z.id === activeZone) || ZONES[1];

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapInstanceRef.current) return;

    const map = L.map(el, {
      center: [-6.27, 107.33],
      zoom: 10,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // CartoDB Dark Matter real map tiles (no API key needed)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    // Load real Kabupaten Karawang OpenStreetMap GeoJSON boundary
    fetch('/karawang.geojson')
      .then((res) => res.json() as Promise<GeoJSON.GeoJsonObject>)
      .then((geojson) => {
        const layer = L.geoJSON(geojson, {
          style: {
            color: '#10b981',
            weight: 2,
            opacity: 0.8,
            fillColor: '#10b981',
            fillOpacity: 0.06,
            dashArray: '4 4',
          },
        }).addTo(map);
        map.fitBounds(layer.getBounds(), { padding: [20, 20] });
      })
      .catch(() => {
        // Ignore if geojson fails to load
      });

    // Add real GPS zone circles & clickable markers
    ZONES.forEach((zone) => {
      L.circle([zone.lat, zone.lng], {
        radius: zone.radiusMeters,
        color: zone.color,
        weight: 1.5,
        opacity: 0.75,
        fillColor: zone.color,
        fillOpacity: 0.14,
      })
        .addTo(map)
        .on('click', () => setActiveZone(zone.id));

      const markerIcon = L.divIcon({
        className: 'krw-map-pin',
        html: `<div style="display:flex;align-items:center;gap:6px;white-space:nowrap;transform:translate(-50%,-50%);cursor:pointer;">
          <span style="width:12px;height:12px;border-radius:9999px;background:${zone.color};box-shadow:0 0 12px ${zone.color};border:2px solid #09090b;"></span>
          <span style="background:rgba(9,9,11,0.88);border:1px solid rgba(255,255,255,0.14);color:#f4f4f5;padding:2px 7px;border-radius:9999px;font-family:monospace;font-size:10px;font-weight:700;">${zone.label}</span>
        </div>`,
        iconSize: [0, 0],
      });

      L.marker([zone.lat, zone.lng], { icon: markerIcon })
        .addTo(map)
        .on('click', () => setActiveZone(zone.id));
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Smooth flyTo when user clicks zone tabs
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (activeZone === 'all') {
      map.flyTo([-6.27, 107.33], 10, { duration: 0.9 });
    } else {
      const z = ZONES.find((item) => item.id === activeZone);
      if (z) {
        map.flyTo([z.lat, z.lng], z.zoom, { duration: 0.9 });
      }
    }
  }, [activeZone]);

  return (
    <section id="peta-karawang" className="relative border-b border-white/10 bg-[#050507] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">
              01 // GEOGRAFI &amp; IDENTITAS
            </p>
            <h2 className="mt-2 text-3xl font-black uppercase tracking-tight text-zinc-50 sm:text-5xl">
              Peta Karawang<span className="text-emerald-400">.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-400">
              Data batas wilayah asli OpenStreetMap Kabupaten Karawang—klik zona untuk terbang ke titik persawahan, pusat kota, atau kawasan industri.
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
              Semua Zona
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

        {/* Real Map + Inspector Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Real Leaflet Dark Map */}
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0e] lg:col-span-7">
            <div className="flex items-center justify-between border-b border-white/10 bg-zinc-950/90 px-4 py-2.5 font-mono text-[11px] text-zinc-400">
              <span>OSM // KAB. KARAWANG, JAWA BARAT</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-400" />
                REAL GEOJSON
              </span>
            </div>
            <div ref={mapContainerRef} className="h-[360px] w-full sm:h-[420px]" />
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
