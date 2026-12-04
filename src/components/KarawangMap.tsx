import React, { useState } from 'react';
import { Factory, MapPin, Sprout, Terminal, Layers } from 'lucide-react';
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
  title: string;
  desc: string;
  highlights: string[];
  accent: string;
  pinX: number;
  pinY: number;
}

const ZONES: ZoneInfo[] = [
  {
    id: 'sawah',
    label: 'Lumbung Padi',
    tag: 'AGRI-TECH // UTARA',
    coords: '-6.18°S 107.32°E',
    title: 'Zona Persawahan Utara',
    desc: 'Hamparan sawah Rengasdengklok, Rawamerta, hingga Cilamaya—identitas asli Karawang sebagai lumbung padi nasional yang menginspirasi solusi agri-tech lokal.',
    highlights: ['Rengasdengklok', 'Cilamaya', 'Petak Sawah Geometris'],
    accent: 'emerald',
    pinX: 280,
    pinY: 115,
  },
  {
    id: 'kota',
    label: 'Kota & Kampus',
    tag: 'COMMUNITY HUB // TENGAH',
    coords: '-6.30°S 107.30°E',
    title: 'Pusat Kota & Ekosistem Kampus',
    desc: 'Titik temu engineer, mahasiswa IT Unsika & kampus lokal, serta lokasi meetup rutin KarawangDev.',
    highlights: ['Karawang Barat', 'Unsika', 'Galuh Mas'],
    accent: 'cyan',
    pinX: 300,
    pinY: 205,
  },
  {
    id: 'industri',
    label: 'Kawasan Industri',
    tag: 'MANUFACTURING // SELATAN',
    coords: '-6.36°S 107.28°E',
    title: 'Sabuk Industri & Otomasi',
    desc: 'Koridor KIIC, Suryacipta, dan KIM—tempat ribuan engineer perangkat lunak, IoT, dan otomasi industri berkarya setiap hari.',
    highlights: ['KIIC', 'Suryacipta', 'Kawasan KIM'],
    accent: 'amber',
    pinX: 255,
    pinY: 285,
  },
];

export default function KarawangMap({ memberCount, projectCount }: KarawangMapProps) {
  const [activeZone, setActiveZone] = useState<ZoneId>('all');

  const selectedZone = ZONES.find((z) => z.id === activeZone) || ZONES[1];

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
              Dari hamparan persawahan di utara hingga sabuk industri di selatan—klik zona untuk melihat denyut teknologi Karawang.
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

        {/* Map + Inspector Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive SVG Map of Kabupaten Karawang */}
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0e] p-4 sm:p-6 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between font-mono text-[11px] text-zinc-500">
              <span>KAB. KARAWANG // TOPOGRAFI DIGITAL</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-400" />
                INTERACTIVE MAP
              </span>
            </div>

            <svg
              viewBox="0 0 600 380"
              className="h-auto w-full select-none"
              role="img"
              aria-label="Peta interaktif Kabupaten Karawang dengan zona persawahan, pusat kota, dan kawasan industri"
            >
              <defs>
                {/* Dot-matrix ocean/land background */}
                <pattern id="krw-dots" width="12" height="12" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="0.9" fill="#27272a" />
                </pattern>
                {/* Rice field terrace pattern (Petak Sawah) */}
                <pattern id="sawah-pattern" width="24" height="16" patternUnits="userSpaceOnUse">
                  <path
                    d="M0 8 H24 M12 0 V8 M0 16 H24 M24 8 V16"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="0.8"
                    strokeOpacity="0.45"
                  />
                  <rect x="2" y="2" width="8" height="4" fill="#10b981" fillOpacity="0.12" />
                  <rect x="14" y="10" width="8" height="4" fill="#34d399" fillOpacity="0.1" />
                </pattern>
                {/* Industrial circuit/factory grid pattern */}
                <pattern id="industri-pattern" width="28" height="28" patternUnits="userSpaceOnUse">
                  <path
                    d="M0 14 H10 L14 10 H28 M14 28 V18 L18 14"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="0.9"
                    strokeOpacity="0.4"
                  />
                  <circle cx="14" cy="10" r="1.5" fill="#f59e0b" fillOpacity="0.55" />
                  <rect x="3" y="18" width="6" height="6" fill="#f59e0b" fillOpacity="0.15" />
                </pattern>
              </defs>

              {/* Background Canvas */}
              <rect width="600" height="380" rx="14" fill="url(#krw-dots)" />

              {/* Laut Jawa Label */}
              <text x="260" y="28" fill="#52525b" fontFamily="monospace" fontSize="10" letterSpacing="3">
                LAUT JAWA
              </text>

              {/* Kabupaten Karawang Outer Silhouette */}
              <path
                d="M150 65 L235 42 L345 55 L465 82 L505 145 L455 215 L410 295 L325 345 L220 330 L165 265 L135 170 Z"
                fill="#111115"
                stroke="#3f3f46"
                strokeWidth="1.5"
              />

              {/* ZONA 1: Persawahan Utara (Paddy Terraces) */}
              <g
                onClick={() => setActiveZone('sawah')}
                className="cursor-pointer transition-opacity duration-300"
                style={{ opacity: activeZone === 'all' || activeZone === 'sawah' ? 1 : 0.2 }}
              >
                <path
                  d="M155 70 L235 48 L342 60 L455 86 L475 148 L395 168 L260 158 L145 145 Z"
                  fill="url(#sawah-pattern)"
                  stroke="#10b981"
                  strokeWidth={activeZone === 'sawah' ? 2 : 1}
                  strokeOpacity={activeZone === 'sawah' ? 0.9 : 0.4}
                />
                {/* Stylized Rice Stalks Glyph */}
                <g transform="translate(205, 88)" stroke="#34d399" strokeWidth="1.4" fill="none">
                  <path d="M0 24 Q2 10 8 2" />
                  <ellipse cx="4" cy="10" rx="2.5" ry="1.2" transform="rotate(-30 4 10)" fill="#34d399" fillOpacity="0.4" />
                  <ellipse cx="7" cy="5" rx="2.5" ry="1.2" transform="rotate(-30 7 5)" fill="#34d399" fillOpacity="0.4" />
                  <path d="M12 24 Q14 12 18 4" />
                  <ellipse cx="15" cy="12" rx="2.5" ry="1.2" transform="rotate(-25 15 12)" fill="#34d399" fillOpacity="0.4" />
                </g>
                <text x="325" y="108" fill="#34d399" fontFamily="monospace" fontSize="10" fontWeight="bold">
                  LUMBUNG PADI
                </text>
              </g>

              {/* Sungai Citarum Curve */}
              <path
                d="M155 235 Q230 215 280 185 T335 90"
                fill="none"
                stroke="#06b6d4"
                strokeWidth="1.5"
                strokeOpacity="0.35"
                strokeDasharray="4 3"
              />
              <text x="165" y="220" fill="#22d3ee" fillOpacity="0.55" fontFamily="monospace" fontSize="8.5">
                Sungai Citarum
              </text>

              {/* ZONA 2: Kawasan Industri (KIIC / Suryacipta / KIM) */}
              <g
                onClick={() => setActiveZone('industri')}
                className="cursor-pointer transition-opacity duration-300"
                style={{ opacity: activeZone === 'all' || activeZone === 'industri' ? 1 : 0.2 }}
              >
                <path
                  d="M172 252 L315 242 L390 285 L325 338 L222 325 Z"
                  fill="url(#industri-pattern)"
                  stroke="#f59e0b"
                  strokeWidth={activeZone === 'industri' ? 2 : 1}
                  strokeOpacity={activeZone === 'industri' ? 0.9 : 0.45}
                />
                {/* Stylized Factory Silhouette */}
                <g transform="translate(200, 278)" stroke="#fbbf24" strokeWidth="1.3" fill="#f59e0b" fillOpacity="0.18">
                  <path d="M0 22 V10 L9 15 V10 L18 15 V6 H26 V22 Z" />
                  <line x1="20" y1="6" x2="20" y2="0" stroke="#fbbf24" />
                  <line x1="24" y1="6" x2="24" y2="1" stroke="#fbbf24" />
                </g>
                <text x="290" y="312" fill="#fbbf24" fontFamily="monospace" fontSize="10" fontWeight="bold">
                  KIIC / SURYACIPTA
                </text>
              </g>

              {/* Network Lines connecting Nodes */}
              <path
                d="M280 115 L300 205 L255 285"
                fill="none"
                stroke="#e4e4e7"
                strokeOpacity="0.2"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />

              {/* Interactive Pins */}
              {ZONES.map((zone) => {
                const isSelected = activeZone === zone.id || (activeZone === 'all' && zone.id === 'kota');
                const colorMap = {
                  emerald: '#10b981',
                  cyan: '#22d3ee',
                  amber: '#f59e0b',
                };
                const fill = colorMap[zone.accent as keyof typeof colorMap];

                return (
                  <g
                    key={zone.id}
                    onClick={() => setActiveZone(zone.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={zone.pinX}
                      cy={zone.pinY}
                      r={isSelected ? 18 : 12}
                      fill={fill}
                      fillOpacity={isSelected ? 0.22 : 0.12}
                    />
                    <circle cx={zone.pinX} cy={zone.pinY} r={isSelected ? 6 : 4.5} fill={fill} />
                    <text
                      x={zone.pinX + 12}
                      y={zone.pinY + 4}
                      fill="#f4f4f5"
                      fontFamily="monospace"
                      fontSize="10.5"
                      fontWeight="bold"
                    >
                      {zone.label}
                    </text>
                  </g>
                );
              })}
            </svg>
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
