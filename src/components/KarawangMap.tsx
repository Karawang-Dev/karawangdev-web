import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Compass,
  Factory,
  Layers,
  MapPin,
  Minus,
  Mountain,
  Move,
  Plus,
  Rotate3d,
  RotateCcw,
  Sprout,
  Terminal,
  Waves,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { BorderBeam } from './magicui/border-beam';
import { Badge } from './ui/badge';

interface KarawangMapProps {
  memberCount: number;
  projectCount: number;
}

type ZoneId = 'all' | 'sawah' | 'kota' | 'industri';
type GestureMode = 'pan' | 'rotate';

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
  camera: {
    center: [number, number];
    zoom: number;
    pitch: number;
    bearing: number;
  };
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
    desc: 'Dataran rendah subur yang membentang dari Rengasdengklok, Rawamerta, hingga pesisir Laut Jawa di Cilamaya & Tanjung Pakis—identitas asli Karawang sebagai lumbung padi nasional.',
    highlights: ['Rengasdengklok', 'Tanjung Pakis', 'Cilamaya'],
    camera: {
      center: [107.355, -6.165],
      zoom: 10.65,
      pitch: 58,
      bearing: -16,
    },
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
    desc: 'Titik temu engineer, mahasiswa IT Unsika & kampus lokal, serta lokasi meetup rutin KarawangDev di sepanjang koridor Sungai Citarum hingga perbatasan Bekasi.',
    highlights: ['Karawang Barat', 'Unsika', 'Galuh Mas'],
    camera: {
      center: [107.308, -6.308],
      zoom: 11.35,
      pitch: 62,
      bearing: 10,
    },
  },
  {
    id: 'industri',
    label: 'Kawasan Industri',
    tag: 'MANUFACTURING // SELATAN',
    coords: '-6.420°S 107.330°E',
    lon: 107.33,
    lat: -6.42,
    color: '#f59e0b',
    title: 'Sabuk Industri & Pegunungan Selatan',
    desc: 'Koridor KIIC, Suryacipta, dan KIM yang menghadap langsung ke lereng karst Pangkalan dan puncak Gunung Sanggabuana (1.291m) di batas Purwakarta & Bogor.',
    highlights: ['KIIC', 'Suryacipta', 'Gn. Sanggabuana'],
    camera: {
      center: [107.31, -6.45],
      zoom: 10.85,
      pitch: 68,
      bearing: 24,
    },
  },
];

const NEIGHBOR_LABELS: Array<{ id: string; name: string; lon: number; lat: number }> = [
  { id: 'bekasi', name: 'KAB. BEKASI', lon: 107.12, lat: -6.26 },
  { id: 'bogor', name: 'KAB. BOGOR', lon: 107.09, lat: -6.54 },
  { id: 'purwakarta', name: 'KAB. PURWAKARTA', lon: 107.47, lat: -6.54 },
  { id: 'subang', name: 'KAB. SUBANG', lon: 107.7, lat: -6.35 },
];

const SPRING_OPT = { stiffness: 95, damping: 24, mass: 0.7 };

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getOrbitCamera(progress: number, reducedMotion: boolean) {
  if (reducedMotion) {
    return {
      center: [107.335, -6.305] as [number, number],
      zoom: 9.75,
      pitch: 58,
      bearing: 0,
    };
  }
  const p = Math.min(1, Math.max(0, progress));
  // Smooth two-segment arc across top -> middle -> bottom viewport scroll
  const bearing = p < 0.5 ? lerp(-34, 4, p * 2) : lerp(4, 38, (p - 0.5) * 2);
  const pitch = p < 0.5 ? lerp(55, 66, p * 2) : lerp(66, 58, (p - 0.5) * 2);
  const zoom = p < 0.5 ? lerp(9.55, 9.95, p * 2) : lerp(9.95, 9.6, (p - 0.5) * 2);
  const lng = lerp(107.32, 107.35, p);
  const lat = p < 0.5 ? lerp(-6.275, -6.315, p * 2) : lerp(-6.315, -6.285, (p - 0.5) * 2);

  return {
    center: [lng, lat] as [number, number],
    zoom,
    pitch,
    bearing,
  };
}

function isWebGLSupported(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function getOpenFreeMapStyleUrl(isDark: boolean): string {
  return isDark
    ? 'https://tiles.openfreemap.org/styles/dark'
    : 'https://tiles.openfreemap.org/styles/positron';
}

function createEsriFallbackStyle(isDark: boolean): Exclude<maplibregl.MapOptions['style'], undefined> {
  return {
    version: 8,
    sources: {
      'esri-base': {
        type: 'raster',
        tiles: [
          isDark
            ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
            : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: isDark ? 16 : 17,
        attribution: '© Esri · © OpenStreetMap · AWS Terrain Tiles',
      },
      ...(isDark
        ? {
            'esri-labels': {
              type: 'raster' as const,
              tiles: [
                'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
              ],
              tileSize: 256,
              maxzoom: 16,
            },
          }
        : {}),
    },
    layers: [
      {
        id: 'esri-base-layer',
        type: 'raster',
        source: 'esri-base',
        paint: {
          'raster-opacity': 0.94,
          'raster-contrast': isDark ? 0.16 : 0.04,
        },
      },
      ...(isDark
        ? [
            {
              id: 'esri-labels-layer',
              type: 'raster' as const,
              source: 'esri-labels',
              paint: { 'raster-opacity': 0.85 },
            },
          ]
        : []),
    ],
  };
}

function applyTerrainAndRegionLayers(map: maplibregl.Map, dark: boolean): void {
  // Subtle coastal/reservoir ocean tint for OpenFreeMap vector styles
  if (map.getLayer('background')) {
    map.setPaintProperty('background', 'background-color', dark ? '#06090e' : '#f4f7f5');
  }
  if (map.getLayer('water')) {
    map.setPaintProperty('water', 'fill-color', dark ? '#071d29' : '#bae6fd');
  }

  if (!map.getSource('terrain-dem')) {
    map.addSource('terrain-dem', {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 14,
      encoding: 'terrarium',
    });
  }

  if (!map.getSource('hillshade-dem')) {
    map.addSource('hillshade-dem', {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 14,
      encoding: 'terrarium',
    });
  }

  if (!map.getSource('karawang-regions')) {
    map.addSource('karawang-regions', {
      type: 'geojson',
      data: '/karawang-region.geojson',
    });
  }

  // Insert hillshade & region highlights beneath roads/buildings/labels when present
  const beforeLayerId = map.getLayer('building')
    ? 'building'
    : map.getLayer('esri-labels-layer')
      ? 'esri-labels-layer'
      : undefined;

  if (!map.getLayer('terrain-hillshade')) {
    map.addLayer(
      {
        id: 'terrain-hillshade',
        type: 'hillshade',
        source: 'hillshade-dem',
        paint: {
          'hillshade-method': 'multidirectional',
          'hillshade-exaggeration': dark ? 0.72 : 0.45,
          'hillshade-shadow-color': dark ? '#020608' : '#334155',
          'hillshade-highlight-color': dark ? '#34d399' : '#ecfdf5',
          'hillshade-accent-color': dark ? '#065f46' : '#059669',
        },
      },
      beforeLayerId
    );
  }

  if (!map.getLayer('neighbor-fill')) {
    map.addLayer(
      {
        id: 'neighbor-fill',
        type: 'fill',
        source: 'karawang-regions',
        filter: ['==', ['get', 'role'], 'neighbor'],
        paint: {
          'fill-color': dark ? '#0f172a' : '#cbd5e1',
          'fill-opacity': dark ? 0.2 : 0.12,
        },
      },
      beforeLayerId
    );
  }

  if (!map.getLayer('neighbor-border')) {
    map.addLayer(
      {
        id: 'neighbor-border',
        type: 'line',
        source: 'karawang-regions',
        filter: ['==', ['get', 'role'], 'neighbor'],
        paint: {
          'line-color': dark ? '#64748b' : '#475569',
          'line-width': 1.2,
          'line-dasharray': [4, 3],
          'line-opacity': dark ? 0.55 : 0.45,
        },
      },
      beforeLayerId
    );
  }

  if (!map.getLayer('karawang-fill')) {
    map.addLayer(
      {
        id: 'karawang-fill',
        type: 'fill',
        source: 'karawang-regions',
        filter: ['==', ['get', 'role'], 'primary'],
        paint: {
          'fill-color': '#10b981',
          'fill-opacity': dark ? 0.13 : 0.11,
        },
      },
      beforeLayerId
    );
  }

  if (!map.getLayer('karawang-glow')) {
    map.addLayer(
      {
        id: 'karawang-glow',
        type: 'line',
        source: 'karawang-regions',
        filter: ['==', ['get', 'role'], 'primary'],
        paint: {
          'line-color': '#10b981',
          'line-width': 9,
          'line-blur': 6,
          'line-opacity': dark ? 0.45 : 0.28,
        },
      },
      beforeLayerId
    );
  }

  if (!map.getLayer('karawang-border')) {
    map.addLayer(
      {
        id: 'karawang-border',
        type: 'line',
        source: 'karawang-regions',
        filter: ['==', ['get', 'role'], 'primary'],
        paint: {
          'line-color': dark ? '#34d399' : '#059669',
          'line-width': 2.5,
          'line-opacity': 0.95,
        },
      },
      beforeLayerId
    );
  }

  map.setTerrain({
    source: 'terrain-dem',
    exaggeration: 2.8,
  });
  map.setSky(getSkyOptions(dark));
}

function getSkyOptions(isDark: boolean): Parameters<maplibregl.MapLibreMap['setSky']>[0] {
  return isDark
    ? {
        'sky-color': '#04080e',
        'horizon-color': '#0b2220',
        'fog-color': '#060a10',
        'fog-ground-blend': 0.55,
        'horizon-fog-blend': 0.65,
        'sky-horizon-blend': 0.72,
      }
    : {
        'sky-color': '#bae6fd',
        'horizon-color': '#ecfdf5',
        'fog-color': '#e2e8f0',
        'fog-ground-blend': 0.45,
        'horizon-fog-blend': 0.6,
        'sky-horizon-blend': 0.75,
      };
}

function buildTextPillEl(text: string, variant: 'sea' | 'neighbor' | 'peak'): HTMLDivElement {
  const el = document.createElement('div');
  el.style.pointerEvents = variant === 'peak' ? 'auto' : 'none';
  el.style.userSelect = 'none';
  if (variant === 'sea') {
    el.className =
      'rounded-full border border-cyan-500/35 bg-cyan-950/75 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-300 shadow backdrop-blur-sm';
  } else if (variant === 'peak') {
    el.className =
      'cursor-pointer rounded-full border border-emerald-400/50 bg-zinc-950/85 px-2 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-emerald-300 shadow-md backdrop-blur-sm transition hover:scale-105';
  } else {
    el.className =
      'rounded border border-white/15 bg-zinc-950/65 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-zinc-300 backdrop-blur-[2px]';
  }
  el.textContent = text;
  return el;
}

export default function KarawangMap({ memberCount, projectCount }: KarawangMapProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const zonePinButtonsRef = useRef<Record<string, HTMLButtonElement>>({});

  const prefersReducedMotion = useReducedMotion();
  const [webglReady] = useState(() => isWebGLSupported());
  const [activeZone, setActiveZone] = useState<ZoneId>('all');
  const [gestureMode, setGestureMode] = useState<GestureMode>('pan');
  const [orbitPaused, setOrbitPaused] = useState(false);
  const [isDraggingMap, setIsDraggingMap] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  const orbitActiveRef = useRef(true);
  orbitActiveRef.current = activeZone === 'all' && !orbitPaused;
  const gestureModeRef = useRef<GestureMode>(gestureMode);
  gestureModeRef.current = gestureMode;
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;
  const fallbackUsedRef = useRef(false);
  const styleReadyOnceRef = useRef(false);
  const prevIsDarkRef = useRef(isDark);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const smoothProgress = useSpring(scrollYProgress, SPRING_OPT);

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);

  const focusZone = useCallback((zoneId: ZoneId) => {
    setActiveZone(zoneId);
    const map = mapRef.current;

    if (zoneId === 'all') {
      setOrbitPaused(false);
      orbitActiveRef.current = true;
      setGestureMode('pan');
      if (map) {
        const cam = getOrbitCamera(smoothProgress.get(), Boolean(prefersReducedMotion));
        map.easeTo({
          ...cam,
          duration: 900,
          essential: true,
        });
      }
      return;
    }

    const zone = ZONES.find((z) => z.id === zoneId);
    if (!zone) return;
    setOrbitPaused(true);
    orbitActiveRef.current = false;
    map?.flyTo({
      center: zone.camera.center,
      zoom: zone.camera.zoom,
      pitch: zone.camera.pitch,
      bearing: zone.camera.bearing,
      duration: 1200,
      essential: true,
    });
  }, [prefersReducedMotion, smoothProgress]);

  // Initialize MapLibre WebGL 3D Terrain Map
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || !webglReady) return;

    const initialCam = getOrbitCamera(smoothProgress.get(), Boolean(prefersReducedMotion));
    const map = new maplibregl.Map({
      container,
      style: getOpenFreeMapStyleUrl(isDarkRef.current),
      center: initialCam.center,
      zoom: initialCam.zoom,
      pitch: initialCam.pitch,
      bearing: initialCam.bearing,
      minZoom: 8.6,
      maxZoom: 14,
      maxPitch: 78,
      maxBounds: [
        [106.45, -7.15],
        [108.25, -5.55],
      ],
      dragPan: true,
      dragRotate: true,
      touchZoomRotate: true,
      touchPitch: true,
      scrollZoom: false, // keep page scroll smooth while driving scroll orbit
      attributionControl: { compact: true },
    });

    mapRef.current = map;

    const pauseOnUserGesture = () => {
      orbitActiveRef.current = false;
      setOrbitPaused(true);
    };

    map.on('mousedown', pauseOnUserGesture);
    map.on('touchstart', pauseOnUserGesture);
    map.on('dragstart', () => {
      pauseOnUserGesture();
      setIsDraggingMap(true);
    });
    map.on('dragend', () => setIsDraggingMap(false));
    map.on('rotatestart', pauseOnUserGesture);
    map.on('pitchstart', pauseOnUserGesture);

    map.on('style.load', () => {
      styleReadyOnceRef.current = true;
      applyTerrainAndRegionLayers(map, isDarkRef.current);
      setMapLoaded(true);
    });

    map.on('error', () => {
      if (!fallbackUsedRef.current && !styleReadyOnceRef.current) {
        fallbackUsedRef.current = true;
        map.setStyle(createEsriFallbackStyle(isDarkRef.current));
      }
    });

    map.on('load', () => {
      // Ambient terrain labels anchored to coordinates on the 3D terrain mesh
      const seaMarker = new maplibregl.Marker({
        element: buildTextPillEl('LAUT JAWA', 'sea'),
        anchor: 'center',
      })
        .setLngLat([107.43, -5.99])
        .addTo(map);

      const peakEl = buildTextPillEl('▲ GN. SANGGABUANA · 1.291M', 'peak');
      peakEl.addEventListener('click', () => {
        focusZone('industri');
        map.flyTo({
          center: [107.245, -6.545],
          zoom: 11.45,
          pitch: 72,
          bearing: 26,
          duration: 1300,
          essential: true,
        });
      });
      const peakMarker = new maplibregl.Marker({
        element: peakEl,
        anchor: 'bottom',
      })
        .setLngLat([107.226, -6.583])
        .addTo(map);

      const created: maplibregl.Marker[] = [seaMarker, peakMarker];

      for (const n of NEIGHBOR_LABELS) {
        created.push(
          new maplibregl.Marker({
            element: buildTextPillEl(n.name, 'neighbor'),
            anchor: 'center',
          })
            .setLngLat([n.lon, n.lat])
            .addTo(map)
        );
      }

      // Interactive 3D Zone Pins
      for (const zone of ZONES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', `Sorot zona ${zone.label}`);
        btn.className = 'group flex cursor-pointer flex-col items-center focus:outline-none';
        btn.innerHTML = `
          <span data-pill class="whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold shadow-lg backdrop-blur transition-transform duration-200 group-hover:scale-105">
            ${zone.label}
          </span>
          <span class="mt-1 h-5 w-0.5" style="background:${zone.color}"></span>
          <span class="h-2.5 w-2.5 rounded-full" style="background:${zone.color};box-shadow:0 0 12px ${zone.color}"></span>
        `;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          focusZone(zone.id);
        });
        zonePinButtonsRef.current[zone.id] = btn;

        created.push(
          new maplibregl.Marker({
            element: btn,
            anchor: 'bottom',
          })
            .setLngLat([zone.lon, zone.lat])
            .addTo(map)
        );
      }

      markersRef.current = created;
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      zonePinButtonsRef.current = {};
      map.remove();
      mapRef.current = null;
      setMapLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webglReady]);

  // Sync pin highlight styling cleanly without recreating markers
  useEffect(() => {
    for (const zone of ZONES) {
      const btn = zonePinButtonsRef.current[zone.id];
      if (!btn) continue;
      const pill = btn.querySelector<HTMLSpanElement>('[data-pill]');
      if (!pill) continue;
      const isSelected = activeZone === zone.id || (activeZone === 'all' && zone.id === 'kota');
      pill.style.borderColor = zone.color;
      pill.style.backgroundColor = isSelected
        ? zone.color
        : isDark
          ? 'rgba(9, 9, 11, 0.9)'
          : 'rgba(255, 255, 255, 0.94)';
      pill.style.color = isSelected ? '#09090b' : isDark ? '#f4f4f5' : '#18181b';
    }
  }, [activeZone, isDark, mapLoaded]);

  // Switch base vector style cleanly on theme toggle (style.load re-applies terrain + GeoJSON layers)
  useEffect(() => {
    if (prevIsDarkRef.current === isDark) return;
    prevIsDarkRef.current = isDark;
    const map = mapRef.current;
    if (!map) return;

    map.setStyle(fallbackUsedRef.current ? createEsriFallbackStyle(isDark) : getOpenFreeMapStyleUrl(isDark));
  }, [isDark]);

  // Smooth scroll-driven 3D camera orbit when scroll orbit is active
  useEffect(() => {
    const unsubscribe = smoothProgress.on('change', (latest) => {
      const map = mapRef.current;
      if (!map || !orbitActiveRef.current || prefersReducedMotion) return;
      const cam = getOrbitCamera(latest, false);
      map.jumpTo({
        center: cam.center,
        zoom: cam.zoom,
        pitch: cam.pitch,
        bearing: cam.bearing,
      });
    });
    return unsubscribe;
  }, [prefersReducedMotion, smoothProgress]);

  // Toggle between manual 1-finger/left-drag Pan vs 1-finger/left-drag 3D Orbit Rotate (desktop + mobile)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (gestureMode === 'pan') {
      map.dragPan.enable();
      return;
    }

    map.dragPan.disable();
    const canvas = map.getCanvas();
    const activePointers = new Map<number, { x: number; y: number }>();

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      orbitActiveRef.current = false;
      setOrbitPaused(true);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      setIsDraggingMap(true);
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture isn't supported
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (gestureModeRef.current !== 'rotate') return;
      if (activePointers.size !== 1 || !activePointers.has(e.pointerId)) return;
      const prev = activePointers.get(e.pointerId)!;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      const nextBearing = map.getBearing() + dx * 0.45;
      const nextPitch = Math.max(15, Math.min(78, map.getPitch() - dy * 0.35));
      map.jumpTo({
        bearing: nextBearing,
        pitch: nextPitch,
      });
    };

    const onPointerEnd = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        setIsDraggingMap(false);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerEnd);
    canvas.addEventListener('pointercancel', onPointerEnd);

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerEnd);
      canvas.removeEventListener('pointercancel', onPointerEnd);
      map.dragPan.enable();
      setIsDraggingMap(false);
    };
  }, [gestureMode, mapLoaded]);

  const selectedZone = ZONES.find((z) => z.id === activeZone) || ZONES[1];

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
              01 // 3D TOPOGRAFI &amp; GEOGRAFI
            </p>
            <h2 className="mt-2 text-3xl font-black uppercase tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl">
              Peta Karawang<span className="text-emerald-600 dark:text-emerald-400">.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
              Peta 3D terrain interaktif dengan data elevasi asli (SRTM DEM)—dari dataran pesisir Laut Jawa, lembah Citarum, hingga puncak Gunung Sanggabuana 1.291m.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => focusZone('all')}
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
              onClick={() => focusZone('sawah')}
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
              onClick={() => focusZone('kota')}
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
              onClick={() => focusZone('industri')}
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
          {/* WebGL 3D Terrain Viewport */}
          <div className="relative min-h-[430px] overflow-hidden rounded-2xl border border-zinc-200 bg-[#05080d] shadow-sm dark:border-white/10 dark:shadow-none sm:min-h-[500px] lg:col-span-7">
            {/* Top Telemetry HUD */}
            <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/90 px-2.5 py-1 text-zinc-700 shadow-sm backdrop-blur dark:border-white/15 dark:bg-zinc-950/80 dark:text-zinc-300">
                <Waves className="h-3 w-3 text-cyan-600 dark:text-cyan-400" />
                LAUT JAWA <span className="hidden sm:inline">· CITARUM</span> · SANGGABUANA
              </span>
              <div className="pointer-events-auto flex items-center gap-1.5">
                {orbitPaused ? (
                  <button
                    type="button"
                    onClick={() => focusZone('all')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/50 bg-zinc-950/85 px-2.5 py-1 text-emerald-300 shadow backdrop-blur transition hover:bg-emerald-500 hover:text-zinc-950"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Orbit
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-emerald-700 backdrop-blur dark:text-emerald-300">
                    <Compass className="h-3 w-3" />
                    <span className="hidden sm:inline">3D TERRAIN ·</span> SCROLL ORBIT
                  </span>
                )}
              </div>
            </div>

            {/* Bottom Interactive Mode Controls (Desktop & Mobile) */}
            <div className="pointer-events-none absolute bottom-2.5 left-3 right-10 z-10 flex items-end justify-between gap-2">
              <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/15 bg-zinc-950/85 p-1 font-mono text-[10px] shadow backdrop-blur">
                <button
                  type="button"
                  onClick={() => {
                    setOrbitPaused(true);
                    orbitActiveRef.current = false;
                    setGestureMode('pan');
                  }}
                  aria-pressed={gestureMode === 'pan'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold transition ${
                    gestureMode === 'pan'
                      ? 'bg-emerald-400 text-zinc-950'
                      : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Move className="h-3 w-3" />
                  Geser
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrbitPaused(true);
                    orbitActiveRef.current = false;
                    setGestureMode('rotate');
                  }}
                  aria-pressed={gestureMode === 'rotate'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold transition ${
                    gestureMode === 'rotate'
                      ? 'bg-cyan-400 text-zinc-950'
                      : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Rotate3d className="h-3 w-3" />
                  Putar 3D
                </button>
              </div>

              <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-zinc-950/85 p-1 shadow backdrop-blur">
                <button
                  type="button"
                  aria-label="Perbesar peta 3D"
                  onClick={() => {
                    setOrbitPaused(true);
                    orbitActiveRef.current = false;
                    mapRef.current?.zoomIn({ duration: 350 });
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Perkecil peta 3D"
                  onClick={() => {
                    setOrbitPaused(true);
                    orbitActiveRef.current = false;
                    mapRef.current?.zoomOut({ duration: 350 });
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {webglReady ? (
              <div
                ref={mapContainerRef}
                className={`h-full min-h-[430px] w-full sm:min-h-[500px] ${
                  isDraggingMap ? 'cursor-grabbing' : 'cursor-grab'
                }`}
                aria-label="Peta 3D Terrain Interaktif Kabupaten Karawang"
              />
            ) : (
              <div className="flex h-full min-h-[430px] flex-col items-center justify-center p-6 text-center text-zinc-400 sm:min-h-[500px]">
                <Mountain className="mb-3 h-8 w-8 text-emerald-400" />
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-200">
                  WebGL 3D Terrain Tidak Tersedia
                </p>
                <p className="mt-1 max-w-xs text-xs text-zinc-400">
                  Aktifkan akselerasi grafis browser untuk menjelajahi topografi 3D Kabupaten Karawang.
                </p>
              </div>
            )}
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
