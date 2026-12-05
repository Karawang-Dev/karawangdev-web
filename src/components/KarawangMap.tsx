import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Factory, Layers, MapPin, Sprout, Terminal, Waves } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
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
  lon: number;
  lat: number;
  color: string;
  title: string;
  desc: string;
  highlights: string[];
}

interface RegionFeature {
  properties: {
    id: string;
    name: string;
    role: 'primary' | 'neighbor';
  };
  geometry: {
    type: 'Polygon';
    coordinates: number[][][];
  };
}

const MAP_W = 540;
const MAP_H = 540;
const BOUNDS = {
  minLon: 107.065,
  maxLon: 107.78,
  minLat: -6.63,
  maxLat: -5.915,
};

function projectLonLat(lon: number, lat: number): { x: number; y: number } {
  const scale = Math.min(
    MAP_W / (BOUNDS.maxLon - BOUNDS.minLon),
    MAP_H / (BOUNDS.maxLat - BOUNDS.minLat)
  );
  const ox = (MAP_W - (BOUNDS.maxLon - BOUNDS.minLon) * scale) / 2;
  const oy = (MAP_H - (BOUNDS.maxLat - BOUNDS.minLat) * scale) / 2;
  return {
    x: ox + (lon - BOUNDS.minLon) * scale,
    y: oy + (BOUNDS.maxLat - lat) * scale,
  };
}

function ringToPath(ring: number[][]): string {
  if (!ring || ring.length === 0) return '';
  return (
    ring
      .map(([lon, lat], idx) => {
        const { x, y } = projectLonLat(lon, lat);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

const ZONES: ZoneInfo[] = [
  {
    id: 'sawah',
    label: 'Lumbung Padi',
    tag: 'AGRI-TECH // PESISIR UTARA',
    coords: '-6.145°S 107.355°E',
    lon: 107.355,
    lat: -6.145,
    color: '#10b981',
    title: 'Zona Persawahan & Pesisir Utara',
    desc: 'Membentang dari Rengasdengklok, Rawamerta, hingga pesisir Laut Jawa di Cilamaya & Tanjung Pakis—identitas asli Karawang sebagai lumbung padi nasional.',
    highlights: ['Rengasdengklok', 'Tanjung Pakis', 'Cilamaya'],
  },
  {
    id: 'kota',
    label: 'Kota & Kampus',
    tag: 'COMMUNITY HUB // TENGAH',
    coords: '-6.308°S 107.305°E',
    lon: 107.305,
    lat: -6.308,
    color: '#22d3ee',
    title: 'Pusat Kota & Ekosistem Kampus',
    desc: 'Titik temu engineer, mahasiswa IT Unsika & kampus lokal, serta lokasi meetup rutin KarawangDev berbatasan langsung dengan koridor Bekasi.',
    highlights: ['Karawang Barat', 'Unsika', 'Galuh Mas'],
  },
  {
    id: 'industri',
    label: 'Kawasan Industri',
    tag: 'MANUFACTURING // SELATAN',
    coords: '-6.420°S 107.330°E',
    lon: 107.33,
    lat: -6.42,
    color: '#f59e0b',
    title: 'Sabuk Industri & Otomasi',
    desc: 'Koridor KIIC, Suryacipta, dan KIM hingga perbatasan Purwakarta & Bogor—tempat ribuan engineer perangkat lunak, IoT, dan otomasi industri berkarya.',
    highlights: ['KIIC', 'Suryacipta', 'Kawasan KIM'],
  },
];

const NEIGHBOR_LABELS: Array<{ id: string; name: string; sub: string; lon: number; lat: number }> = [
  { id: 'bekasi', name: 'KAB. BEKASI', sub: 'BARAT', lon: 107.17, lat: -6.28 },
  { id: 'bogor', name: 'KAB. BOGOR', sub: 'BARAT DAYA', lon: 107.135, lat: -6.515 },
  { id: 'purwakarta', name: 'KAB. PURWAKARTA', sub: 'SELATAN', lon: 107.465, lat: -6.515 },
  { id: 'subang', name: 'KAB. SUBANG', sub: 'TIMUR', lon: 107.665, lat: -6.375 },
];

const SPRING_OPT = { stiffness: 105, damping: 24, mass: 0.65 };

export default function KarawangMap({ memberCount, projectCount }: KarawangMapProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const [activeZone, setActiveZone] = useState<ZoneId>('all');
  const [regions, setRegions] = useState<Array<{ id: string; name: string; role: 'primary' | 'neighbor'; path: string }>>([]);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  // Scroll-driven 3D orbital rotation across the entire section viewport passage
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, SPRING_OPT);
  const hoverRx = useSpring(useMotionValue(0), SPRING_OPT);
  const hoverRz = useSpring(useMotionValue(0), SPRING_OPT);

  const scrollRx = useTransform(smoothProgress, [0, 0.5, 1], [56, 46, 35]);
  const scrollRz = useTransform(smoothProgress, [0, 0.5, 1], [-32, -8, 22]);
  const baseScale = useTransform(smoothProgress, [0, 0.5, 1], [0.91, 1.03, 0.94]);

  const combinedRx = useTransform([scrollRx, hoverRx], ([s, h]) =>
    prefersReducedMotion ? 46 : (s as number) + (h as number)
  );
  const combinedRz = useTransform([scrollRz, hoverRz], ([s, h]) =>
    prefersReducedMotion ? -8 : (s as number) + (h as number)
  );
  const scaleValue = useTransform(baseScale, (v) => (prefersReducedMotion ? 1 : v));

  // Keep 3D pins upright while map plane rotates smoothly during scroll
  const pinNegRz = useTransform(combinedRz, (v) => -v);
  const pinNegRx = useTransform(combinedRx, (v) => -v * 0.52);

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);

  const selectedZone = ZONES.find((z) => z.id === activeZone) || ZONES[1];

  useEffect(() => {
    fetch('/karawang-region.geojson')
      .then((res) => res.json() as Promise<{ features: RegionFeature[] }>)
      .then((geojson) => {
        const parsed = (geojson.features ?? [])
          .map((feat) => ({
            id: feat.properties?.id || 'region',
            name: feat.properties?.name || '',
            role: feat.properties?.role || 'neighbor',
            path: ringToPath(feat.geometry?.coordinates?.[0] ?? []),
          }))
          .filter((r) => Boolean(r.path));
        setRegions(parsed);
      })
      .catch(() => {});
  }, []);

  const neighborRegions = useMemo(() => regions.filter((r) => r.role === 'neighbor'), [regions]);
  const karawangRegion = useMemo(() => regions.find((r) => r.id === 'karawang'), [regions]);
  const seaLabelPos = useMemo(() => projectLonLat(107.56, -6.04), []);
  const sawahClipSplitY = useMemo(() => projectLonLat(107.3, -6.24).y, []);
  const industriClipStartY = useMemo(() => projectLonLat(107.3, -6.36).y, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    hoverRx.set(-ny * 10);
    hoverRz.set(nx * 14);
  };

  const handleMouseLeave = () => {
    hoverRx.set(0);
    hoverRz.set(0);
  };

  return (
    <section
      ref={sectionRef}
      id="peta-karawang"
      className="relative border-b border-zinc-200 bg-[#f0f3ef] py-20 transition-colors duration-300 dark:border-white/10 dark:bg-[#050507] sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
          whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
              01 // GEOGRAFI &amp; IDENTITAS
            </p>
            <h2 className="mt-2 text-3xl font-black uppercase tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl">
              Peta Karawang<span className="text-emerald-600 dark:text-emerald-400">.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
              Peta wilayah asli Kabupaten Karawang beserta batas Laut Jawa dan kabupaten tetangga dalam perspektif 3D isometrik—otomatis berotasi mengikuti scroll halaman.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveZone('all')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase transition-all ${
                activeZone === 'all'
                  ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-950'
                  : 'border border-zinc-300 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-white/25 dark:hover:text-zinc-200'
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
                  ? 'bg-emerald-500 text-zinc-950 dark:bg-emerald-400'
                  : 'border border-zinc-300 bg-white text-zinc-600 hover:border-emerald-500/50 hover:text-emerald-700 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-emerald-400/40 dark:hover:text-emerald-300'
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
                  ? 'bg-cyan-500 text-zinc-950 dark:bg-cyan-400'
                  : 'border border-zinc-300 bg-white text-zinc-600 hover:border-cyan-500/50 hover:text-cyan-700 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-cyan-400/40 dark:hover:text-cyan-300'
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
                  : 'border border-zinc-300 bg-white text-zinc-600 hover:border-amber-500/50 hover:text-amber-700 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-amber-400/40 dark:hover:text-amber-300'
              }`}
            >
              <Factory className="h-3.5 w-3.5" />
              Industri
            </button>
          </div>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 3D Scroll-Orbit Isometric Territory Stage */}
          <div
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative flex min-h-[400px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-[#f6f9f8] p-5 shadow-sm dark:border-white/10 dark:bg-[#06080d] dark:shadow-none sm:min-h-[470px] lg:col-span-7"
            style={{
              backgroundImage: isDark
                ? 'radial-gradient(rgba(16,185,129,0.12) 1px, transparent 1px)'
                : 'radial-gradient(rgba(5,150,105,0.15) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            {/* Top Telemetry HUD */}
            <div className="pointer-events-none absolute top-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/85 px-2.5 py-1 backdrop-blur dark:border-white/10 dark:bg-zinc-950/80">
                <Waves className="h-3 w-3 text-cyan-600 dark:text-cyan-400" />
                PANTURA · LAUT JAWA &amp; JAWA BARAT
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-700 dark:text-emerald-400">
                <Compass className="h-3 w-3" />
                SCROLL ORBIT · HOVER TILT
              </span>
            </div>

            {/* Bottom Legend Bar */}
            <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-zinc-500">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-emerald-500"></span>
                  Kab. Karawang
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-zinc-400 dark:bg-zinc-600"></span>
                  Kab. Sekitar
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-sky-400/70 dark:bg-cyan-700"></span>
                  Laut Jawa
                </span>
              </div>
              <span className="hidden sm:inline">6.0°S – 6.6°S // 107.1°E – 107.7°E</span>
            </div>

            {/* Scroll & Hover Driven 3D Slab */}
            <motion.div
              className="relative h-[300px] w-[300px] sm:h-[360px] sm:w-[360px]"
              style={{
                transformPerspective: 1050,
                rotateX: combinedRx,
                rotateZ: combinedRz,
                scale: scaleValue,
                transformStyle: 'preserve-3d',
              }}
            >
              {/* 3D Base Extrusion Plate Shadow */}
              <div
                className="absolute inset-0 rounded-3xl border border-emerald-500/25 bg-zinc-900/15 shadow-2xl dark:bg-black/65"
                style={{ transform: 'translateZ(-18px)' }}
              />

              {/* Cartographic Map Base Slab (Sea + Neighboring Regencies + Base Karawang) */}
              <div className="relative h-full w-full overflow-hidden rounded-3xl border border-zinc-300/90 shadow-xl dark:border-white/15">
                <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="h-full w-full">
                  <defs>
                    <linearGradient id="sea-grad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor={isDark ? '#071b27' : '#d5ecf7'} />
                      <stop offset="100%" stopColor={isDark ? '#0b293b' : '#bfe2f4'} />
                    </linearGradient>
                    <pattern id="sea-waves" width="32" height="16" patternUnits="userSpaceOnUse">
                      <path
                        d="M0 8 Q8 3 16 8 T32 8"
                        fill="none"
                        stroke={isDark ? '#38bdf8' : '#0284c7'}
                        strokeWidth="0.7"
                        strokeOpacity={isDark ? '0.16' : '0.24'}
                      />
                    </pattern>
                    <pattern id="iso-sawah" width="16" height="12" patternUnits="userSpaceOnUse">
                      <path
                        d="M0 6 H16 M8 0 V6 M0 12 H16"
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="0.8"
                        strokeOpacity="0.45"
                      />
                    </pattern>
                    <pattern id="iso-industri" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path
                        d="M0 10 H7 L10 7 H20 M10 20 V13"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="0.8"
                        strokeOpacity="0.4"
                      />
                    </pattern>
                    {karawangRegion && (
                      <clipPath id="krw-clip-region">
                        <path d={karawangRegion.path} />
                      </clipPath>
                    )}
                  </defs>

                  {/* 1. Laut Jawa Ocean Layer */}
                  <rect width={MAP_W} height={MAP_H} fill="url(#sea-grad)" />
                  <rect width={MAP_W} height={MAP_H} fill="url(#sea-waves)" />

                  {/* Coastal Radar Bathymetry Rings in Laut Jawa */}
                  <circle
                    cx={seaLabelPos.x - 45}
                    cy={seaLabelPos.y + 40}
                    r="110"
                    fill="none"
                    stroke={isDark ? '#38bdf8' : '#0284c7'}
                    strokeOpacity="0.14"
                    strokeDasharray="4 5"
                  />
                  <circle
                    cx={seaLabelPos.x - 45}
                    cy={seaLabelPos.y + 40}
                    r="180"
                    fill="none"
                    stroke={isDark ? '#38bdf8' : '#0284c7'}
                    strokeOpacity="0.09"
                    strokeDasharray="4 6"
                  />

                  {/* 2. Neighboring West Java Regencies (Bekasi, Bogor, Purwakarta, Subang) */}
                  {neighborRegions.map((reg) => (
                    <path
                      key={reg.id}
                      d={reg.path}
                      fill={isDark ? '#12161e' : '#e5eae6'}
                      stroke={isDark ? '#334155' : '#94a3b8'}
                      strokeWidth="1.2"
                      strokeDasharray="4 3"
                    />
                  ))}

                  {/* Neighbor Labels */}
                  {NEIGHBOR_LABELS.map((lbl) => {
                    const pos = projectLonLat(lbl.lon, lbl.lat);
                    return (
                      <g key={lbl.id} transform={`translate(${pos.x}, ${pos.y})`} className="select-none pointer-events-none">
                        <text
                          textAnchor="middle"
                          fill={isDark ? '#64748b' : '#475569'}
                          fontSize="11"
                          fontWeight="700"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          letterSpacing="1.4"
                        >
                          {lbl.name}
                        </text>
                        <text
                          y="13"
                          textAnchor="middle"
                          fill={isDark ? '#475569' : '#64748b'}
                          fontSize="8.5"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          letterSpacing="1.2"
                        >
                          {lbl.sub}
                        </text>
                      </g>
                    );
                  })}

                  {/* Laut Jawa Nautical Label */}
                  <g transform={`translate(${seaLabelPos.x}, ${seaLabelPos.y})`} className="select-none pointer-events-none">
                    <text
                      textAnchor="middle"
                      fill={isDark ? '#38bdf8' : '#0369a1'}
                      fontSize="13"
                      fontWeight="800"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      letterSpacing="2.8"
                    >
                      LAUT JAWA
                    </text>
                    <text
                      y="14"
                      textAnchor="middle"
                      fill={isDark ? '#0ea5e9' : '#0284c7'}
                      fillOpacity="0.75"
                      fontSize="8.5"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      letterSpacing="1.5"
                    >
                      JAVA SEA // NORTH
                    </text>
                  </g>

                  {/* Cardinal Compass Rose on Sea Edge */}
                  <g transform="translate(476, 48)" className="select-none pointer-events-none">
                    <circle
                      r="18"
                      fill={isDark ? 'rgba(6, 18, 28, 0.7)' : 'rgba(255,255,255,0.65)'}
                      stroke={isDark ? '#38bdf8' : '#0284c7'}
                      strokeOpacity="0.45"
                    />
                    <path d="M0 -11 L3.5 0 L0 -2 L-3.5 0 Z" fill={isDark ? '#34d399' : '#059669'} />
                    <path d="M0 11 L3.5 0 L0 2 L-3.5 0 Z" fill={isDark ? '#475569' : '#94a3b8'} />
                    <text
                      y="-13"
                      textAnchor="middle"
                      fill={isDark ? '#e2e8f0' : '#0f172a'}
                      fontSize="7"
                      fontWeight="800"
                      fontFamily="ui-monospace, monospace"
                    >
                      U
                    </text>
                  </g>

                  {/* Baseplate Shadow Footprint of Karawang */}
                  {karawangRegion && (
                    <path
                      d={karawangRegion.path}
                      fill={isDark ? '#020604' : '#0f172a'}
                      fillOpacity={isDark ? '0.65' : '0.18'}
                      transform="translate(4, 6)"
                    />
                  )}
                </svg>
              </div>

              {/* 3. Lifted 3D Karawang Primary Territory SVG (floats off Jawa Barat slab) */}
              <svg
                viewBox={`0 0 ${MAP_W} ${MAP_H}`}
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                style={{ transform: 'translateZ(12px)' }}
              >
                {karawangRegion && (
                  <>
                    <path
                      d={karawangRegion.path}
                      fill={isDark ? '#0b221a' : '#f2fbf7'}
                      stroke={isDark ? '#34d399' : '#059669'}
                      strokeWidth="2.6"
                      strokeLinejoin="round"
                    />

                    {/* Clipped North Rice Field Zone & South Industrial Zone */}
                    <g clipPath="url(#krw-clip-region)">
                      <rect
                        x="0"
                        y="0"
                        width={MAP_W}
                        height={sawahClipSplitY}
                        fill="url(#iso-sawah)"
                        opacity={activeZone === 'all' || activeZone === 'sawah' ? 0.95 : 0.16}
                      />
                      <rect
                        x="0"
                        y={industriClipStartY}
                        width={MAP_W}
                        height={MAP_H - industriClipStartY}
                        fill="url(#iso-industri)"
                        opacity={activeZone === 'all' || activeZone === 'industri' ? 0.95 : 0.16}
                      />
                      {/* Subtle Central Tech Hub Glow */}
                      <circle
                        cx={projectLonLat(107.305, -6.308).x}
                        cy={projectLonLat(107.305, -6.308).y}
                        r="48"
                        fill="#22d3ee"
                        opacity={activeZone === 'all' || activeZone === 'kota' ? 0.14 : 0.03}
                      />
                    </g>
                  </>
                )}
              </svg>

              {/* 4. Floating Upright 3D Zone Pins projected directly from lat/lon */}
              {ZONES.map((zone) => {
                const isSelected = activeZone === zone.id || (activeZone === 'all' && zone.id === 'kota');
                const { x, y } = projectLonLat(zone.lon, zone.lat);
                const leftPct = (x / MAP_W) * 100;
                const topPct = (y / MAP_H) * 100;

                return (
                  <motion.button
                    key={zone.id}
                    type="button"
                    onClick={() => setActiveZone(zone.id)}
                    aria-label={`Sorot zona ${zone.label}`}
                    className="group absolute z-20 flex cursor-pointer flex-col items-center"
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      x: '-50%',
                      y: '-88%',
                      z: isSelected ? 46 : 26,
                      rotateZ: pinNegRz,
                      rotateX: pinNegRx,
                      transformStyle: 'preserve-3d',
                    }}
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.96 }}
                  >
                    <span
                      className="whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold shadow-lg backdrop-blur"
                      style={{
                        backgroundColor: isSelected
                          ? zone.color
                          : isDark
                            ? 'rgba(9, 9, 11, 0.92)'
                            : 'rgba(255, 255, 255, 0.96)',
                        borderColor: zone.color,
                        color: isSelected ? '#09090b' : isDark ? '#f4f4f5' : '#18181b',
                      }}
                    >
                      {zone.label}
                    </span>
                    <span className="mt-1 h-5 w-0.5" style={{ backgroundColor: zone.color }} />
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: zone.color,
                        boxShadow: `0 0 12px ${zone.color}`,
                      }}
                    />
                  </motion.button>
                );
              })}
            </motion.div>
          </div>

          {/* Right Side: Interactive Zone Inspector */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0d0d12] dark:shadow-none lg:col-span-5">
            <BorderBeam size={110} duration={9} />

            <AnimatePresence mode="wait">
              <motion.div
                key={selectedZone.id}
                initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="emerald">{selectedZone.tag}</Badge>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                    <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    {selectedZone.coords}
                  </span>
                </div>

                <h3 className="mt-5 text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                  {selectedZone.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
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
                        className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1 font-mono text-xs text-zinc-700 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 grid grid-cols-2 gap-3 border-t border-zinc-200 pt-5 dark:border-white/10">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-white/10 dark:bg-black/40">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Developer Lokal</p>
                <p className="mt-1 font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">{memberCount}</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-white/10 dark:bg-black/40">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Karya Terbuka</p>
                <p className="mt-1 font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">{projectCount}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
