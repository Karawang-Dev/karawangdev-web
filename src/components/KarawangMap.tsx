import React, { useEffect, useState } from 'react';
import { Factory, Layers, MapPin, Sprout, Terminal } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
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
  xPct: number;
  yPct: number;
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
    xPct: 46,
    yPct: 30,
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
    xPct: 44,
    yPct: 54,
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
    xPct: 38,
    yPct: 72,
    color: '#f59e0b',
    title: 'Sabuk Industri & Otomasi',
    desc: 'Koridor KIIC, Suryacipta, dan KIM—tempat ribuan engineer perangkat lunak, IoT, dan otomasi industri berkarya setiap hari.',
    highlights: ['KIIC', 'Suryacipta', 'Kawasan KIM'],
  },
];

export default function KarawangMap({ memberCount, projectCount }: KarawangMapProps) {
  const [activeZone, setActiveZone] = useState<ZoneId>('all');
  const [boundaryPath, setBoundaryPath] = useState<string>('');
  const [tilt, setTilt] = useState({ rx: 48, rz: -14 });
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);

  const selectedZone = ZONES.find((z) => z.id === activeZone) || ZONES[1];

  // Convert real OpenStreetMap Karawang GeoJSON coordinates into a crisp SVG path (zero API keys)
  useEffect(() => {
    fetch('/karawang.geojson')
      .then((res) => res.json() as Promise<{ features: Array<{ geometry: { coordinates: number[][][] } }> }>)
      .then((geojson) => {
        const ring = geojson.features?.[0]?.geometry?.coordinates?.[0];
        if (!ring || ring.length === 0) return;

        let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
        for (const [lon, lat] of ring) {
          if (lon < minLon) minLon = lon;
          if (lon > maxLon) maxLon = lon;
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
        }

        const w = 500;
        const h = 420;
        const pad = 28;
        const scale = Math.min((w - pad * 2) / (maxLon - minLon), (h - pad * 2) / (maxLat - minLat));
        const offsetX = (w - (maxLon - minLon) * scale) / 2;
        const offsetY = (h - (maxLat - minLat) * scale) / 2;

        const d = ring
          .map(([lon, lat], idx) => {
            const x = offsetX + (lon - minLon) * scale;
            const y = offsetY + (maxLat - lat) * scale;
            return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
          })
          .join(' ') + ' Z';

        setBoundaryPath(d);
      })
      .catch(() => {});
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: 48 - ny * 12, rz: -14 + nx * 16 });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 48, rz: -14 });
  };

  return (
    <section id="peta-karawang" className="relative border-b border-zinc-200 bg-[#f0f3ef] py-20 transition-colors duration-300 dark:border-white/10 dark:bg-[#050507] sm:py-24">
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
              Siluet wilayah asli Kabupaten Karawang dalam perspektif 3D isometrik—klik zona untuk menyorot persawahan utara, pusat kota, atau kawasan industri.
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
          {/* 3D Isometric Floating Territory Visual (No External Tiles / No API Keys) */}
          <div
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative flex min-h-[380px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-[#f9fbf9] p-6 shadow-sm dark:border-white/10 dark:bg-[#08080c] dark:shadow-none sm:min-h-[440px] lg:col-span-7"
            style={{
              backgroundImage: isDark
                ? 'radial-gradient(rgba(16,185,129,0.12) 1px, transparent 1px)'
                : 'radial-gradient(rgba(5,150,105,0.16) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between font-mono text-[10px] text-zinc-500">
              <span>KARAWANG // 3D ISOMETRIC ELEMENT</span>
              <span className="text-emerald-600 dark:text-emerald-400">HOVER TO TILT</span>
            </div>

            {/* Tilted 3D Plane */}
            <div
              className="relative h-[300px] w-[340px] transition-transform duration-300 ease-out sm:h-[360px] sm:w-[420px]"
              style={{
                transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateZ(${tilt.rz}deg)`,
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Base Shadow Layer */}
              <div
                className="absolute inset-0 rounded-2xl border border-emerald-500/20 bg-emerald-500/5"
                style={{ transform: 'translateZ(-18px)' }}
              />

              {/* Territory Polygon Layer */}
              <svg viewBox="0 0 500 420" className="h-full w-full overflow-visible">
                <defs>
                  <pattern id="iso-sawah" width="18" height="14" patternUnits="userSpaceOnUse">
                    <path d="M0 7 H18 M9 0 V7 M0 14 H18" fill="none" stroke="#10b981" strokeWidth="0.8" strokeOpacity="0.4" />
                  </pattern>
                  <pattern id="iso-industri" width="22" height="22" patternUnits="userSpaceOnUse">
                    <path d="M0 11 H8 L11 8 H22 M11 22 V14" fill="none" stroke="#f59e0b" strokeWidth="0.8" strokeOpacity="0.35" />
                  </pattern>
                  {boundaryPath && (
                    <clipPath id="krw-clip">
                      <path d={boundaryPath} />
                    </clipPath>
                  )}
                </defs>

                {boundaryPath && (
                  <>
                    {/* Base Fill */}
                    <path
                      d={boundaryPath}
                      fill={isDark ? '#0f1116' : '#ffffff'}
                      stroke={isDark ? '#10b981' : '#059669'}
                      strokeWidth="2.5"
                      strokeOpacity="0.9"
                    />

                    {/* Clipped North Rice Field Zone & South Industrial Zone */}
                    <g clipPath="url(#krw-clip)">
                      <rect
                        x="0"
                        y="0"
                        width="500"
                        height="200"
                        fill="url(#iso-sawah)"
                        opacity={activeZone === 'all' || activeZone === 'sawah' ? 0.9 : 0.15}
                      />
                      <rect
                        x="0"
                        y="245"
                        width="500"
                        height="180"
                        fill="url(#iso-industri)"
                        opacity={activeZone === 'all' || activeZone === 'industri' ? 0.9 : 0.15}
                      />
                    </g>
                  </>
                )}
              </svg>

              {/* Floating 3D Zone Pins rising off the tilted plane */}
              {ZONES.map((zone) => {
                const isSelected = activeZone === zone.id || (activeZone === 'all' && zone.id === 'kota');
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => setActiveZone(zone.id)}
                    className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center cursor-pointer"
                    style={{
                      left: `${zone.xPct}%`,
                      top: `${zone.yPct}%`,
                      transform: `translate(-50%, -50%) translateZ(${isSelected ? 42 : 24}px) rotateZ(${-tilt.rz}deg) rotateX(${-tilt.rx * 0.55}deg)`,
                      transition: 'transform 0.3s ease',
                    }}
                  >
                    <span
                      className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold shadow-lg backdrop-blur"
                      style={{
                        backgroundColor: isSelected
                          ? zone.color
                          : isDark
                            ? 'rgba(9, 9, 11, 0.92)'
                            : 'rgba(255, 255, 255, 0.95)',
                        borderColor: zone.color,
                        color: isSelected ? '#09090b' : isDark ? '#f4f4f5' : '#18181b',
                      }}
                    >
                      {zone.label}
                    </span>
                    <span
                      className="mt-1 h-5 w-0.5"
                      style={{ backgroundColor: zone.color }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: zone.color,
                        boxShadow: `0 0 12px ${zone.color}`,
                      }}
                    />
                  </button>
                );
              })}
            </div>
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
