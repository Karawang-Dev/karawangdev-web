import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  Factory,
  Layers,
  MapPin,
  Minus,
  Mountain,
  Plus,
  Rotate3d,
  RotateCcw,
  Sprout,
  Sun,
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
type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'storm';

interface LiveWeatherState {
  kind: WeatherKind;
  label: string;
  tempC: number | null;
}

interface CameraPose {
  yaw: number;
  pitch: number;
  distance: number;
  targetX: number;
  targetZ: number;
}

interface ZoneInfo {
  id: Exclude<ZoneId, 'all'>;
  label: string;
  tag: string;
  coords: string;
  lon: number;
  lat: number;
  color: string;
  rgb: [number, number, number];
  title: string;
  desc: string;
  highlights: string[];
  pose: CameraPose;
}

const TERRAIN_BOUNDS = {
  minLon: 107.02,
  maxLon: 107.78,
  minLat: -6.64,
  maxLat: -5.88,
};

const MESH_RES = 144;
const HEIGHT_SCALE = 0.44;
const SPRING_OPT = { stiffness: 90, damping: 22, mass: 0.7 };

const ZONES: ZoneInfo[] = [
  {
    id: 'sawah',
    label: 'Lumbung Padi',
    tag: 'AGRI-TECH // PESISIR UTARA',
    coords: '-6.145°S 107.355°E',
    lon: 107.355,
    lat: -6.145,
    color: '#10b981',
    rgb: [0.06, 0.85, 0.56],
    title: 'Zona Persawahan & Pesisir Utara',
    desc: 'Dataran rendah subur yang membentang dari Rengasdengklok, Rawamerta, hingga pesisir Laut Jawa di Cilamaya & Tanjung Pakis—identitas asli Karawang sebagai lumbung padi nasional.',
    highlights: ['Rengasdengklok', 'Tanjung Pakis', 'Cilamaya'],
    pose: { yaw: -0.32, pitch: 0.56, distance: 1.85, targetX: -0.1, targetZ: -0.28 },
  },
  {
    id: 'kota',
    label: 'Kota & Kampus',
    tag: 'COMMUNITY HUB // TENGAH',
    coords: '-6.308°S 107.305°E',
    lon: 107.305,
    lat: -6.308,
    color: '#22d3ee',
    rgb: [0.13, 0.83, 0.93],
    title: 'Pusat Kota & Ekosistem Kampus',
    desc: 'Titik temu engineer, mahasiswa IT Unsika & kampus lokal, serta lokasi meetup rutin KarawangDev di sepanjang koridor Sungai Citarum hingga perbatasan Bekasi.',
    highlights: ['Karawang Barat', 'Unsika', 'Galuh Mas'],
    pose: { yaw: 0.14, pitch: 0.62, distance: 1.72, targetX: -0.22, targetZ: 0.1 },
  },
  {
    id: 'industri',
    label: 'Kawasan Industri',
    tag: 'MANUFACTURING // SELATAN',
    coords: '-6.420°S 107.330°E',
    lon: 107.33,
    lat: -6.42,
    color: '#f59e0b',
    rgb: [0.96, 0.68, 0.12],
    title: 'Sabuk Industri & Pegunungan Selatan',
    desc: 'Koridor KIIC, Suryacipta, dan KIM yang menghadap langsung ke lereng karst Pangkalan dan puncak Gunung Sanggabuana (1.291m) di batas Purwakarta & Bogor.',
    highlights: ['KIIC', 'Suryacipta', 'Gn. Sanggabuana'],
    pose: { yaw: 0.44, pitch: 0.48, distance: 1.82, targetX: -0.22, targetZ: 0.45 },
  },
];

const AMBIENT_LABELS: Array<{ id: string; text: string; lon: number; lat: number; kind: 'sea' | 'neighbor' | 'peak' }> = [
  { id: 'sea', text: 'LAUT JAWA', lon: 107.56, lat: -6.02, kind: 'sea' },
  { id: 'bekasi', text: 'KAB. BEKASI', lon: 107.11, lat: -6.27, kind: 'neighbor' },
  { id: 'bogor', text: 'KAB. BOGOR', lon: 107.10, lat: -6.54, kind: 'neighbor' },
  { id: 'purwakarta', text: 'KAB. PURWAKARTA', lon: 107.47, lat: -6.54, kind: 'neighbor' },
  { id: 'subang', text: 'KAB. SUBANG', lon: 107.68, lat: -6.36, kind: 'neighbor' },
  { id: 'peak', text: '▲ GN. SANGGABUANA · 1.291M', lon: 107.226, lat: -6.583, kind: 'peak' },
];

function lonLatToWorldXZ(lon: number, lat: number): [number, number] {
  const u = (lon - TERRAIN_BOUNDS.minLon) / (TERRAIN_BOUNDS.maxLon - TERRAIN_BOUNDS.minLon);
  const v = (TERRAIN_BOUNDS.maxLat - lat) / (TERRAIN_BOUNDS.maxLat - TERRAIN_BOUNDS.minLat);
  return [(u - 0.5) * 2.0, (v - 0.5) * 2.0];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function getScrollPose(progress: number, reducedMotion: boolean): CameraPose {
  if (reducedMotion) {
    return { yaw: -0.14, pitch: 0.6, distance: 2.38, targetX: -0.05, targetZ: 0.04 };
  }
  const p = clamp(progress, 0, 1);
  return {
    yaw: lerp(-0.56, 0.56, p),
    pitch: p < 0.5 ? lerp(0.68, 0.46, p * 2) : lerp(0.46, 0.64, (p - 0.5) * 2),
    distance: p < 0.5 ? lerp(2.58, 2.22, p * 2) : lerp(2.22, 2.48, (p - 0.5) * 2),
    targetX: -0.05,
    targetZ: lerp(-0.02, 0.08, p),
  };
}

// Column-major 4x4 perspective matrix & lookAt helpers
function createPerspective(fovyRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1.0 / Math.tan(fovyRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function createLookAt(
  eye: [number, number, number],
  center: [number, number, number],
  up: [number, number, number]
): Float32Array {
  let zx = eye[0] - center[0];
  let zy = eye[1] - center[1];
  let zz = eye[2] - center[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len;
  zy /= len;
  zz /= len;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len;
  xy /= len;
  xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ]);
}

function multiplyMat4(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

function projectToScreen(
  mvp: Float32Array,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number
): { sx: number; sy: number; visible: boolean } {
  const cx = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12];
  const cy = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13];
  const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
  if (cw <= 0.05) return { sx: 0, sy: 0, visible: false };
  const ndcX = cx / cw;
  const ndcY = cy / cw;
  const visible = ndcX >= -1.15 && ndcX <= 1.15 && ndcY >= -1.15 && ndcY <= 1.15;
  return {
    sx: (ndcX * 0.5 + 0.5) * width,
    sy: (0.5 - ndcY * 0.5) * height,
    visible,
  };
}

const VERTEX_SHADER = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec3 aMeta;

  uniform mat4 uMvp;
  uniform vec3 uCamPos;
  uniform float uTime;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vMeta;
  varying float vDistCam;

  void main() {
    vec3 pos = aPos;
    // Animated Laut Jawa swells on both water surface & cutaway ocean rim
    bool isSeaSurface = aMeta.x > -0.25 && aMeta.x < 0.15;
    bool isSeaTopSkirt = aMeta.x > -1.5 && aMeta.x < -0.5 && aMeta.y < 0.15;
    if (isSeaSurface || isSeaTopSkirt) {
      float w1 = sin(aPos.x * 11.0 + aPos.z * 8.5 + uTime * 2.0);
      float w2 = cos(aPos.x * 19.0 - aPos.z * 15.0 + uTime * 2.65);
      float w3 = sin((aPos.x + aPos.z) * 29.0 - uTime * 3.2);
      float waveH = w1 * 0.0085 + w2 * 0.005 + w3 * 0.0025;
      pos.y += 0.008 + waveH;
    }
    vWorldPos = pos;
    vNormal = aNormal;
    vMeta = aMeta;
    vDistCam = length(uCamPos - pos);
    gl_Position = uMvp * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vMeta;
  varying float vDistCam;

  uniform vec3 uCamPos;
  uniform float uTime;
  uniform float uIsDark;
  uniform vec2 uFocusPos;
  uniform vec3 uFocusColor;
  uniform float uFocusActive;
  uniform float uRain;
  uniform float uCloud;
  uniform float uFlash;

  float hash12(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(vec3(-0.55, 0.82, 0.45));

    float role = vMeta.x;        // 0 = sea, 0.5 = neighbor land, 1.0 = Karawang, -1.0 = slab skirt
    float border = vMeta.y;      // 0..1 Karawang border glow
    float elev = vMeta.z;        // 0..1 baked height

    // Base slab edge skirt walls (monochrome cutaway block vs solid terrain slab)
    if (role < -0.5) {
      float band = smoothstep(-0.14, 0.06, vWorldPos.y);
      if (border < 0.15) {
        vec3 deepCut = uIsDark > 0.5 ? vec3(0.018, 0.022, 0.030) : vec3(0.62, 0.66, 0.69);
        vec3 topCut = uIsDark > 0.5 ? vec3(0.072, 0.088, 0.105) : vec3(0.80, 0.84, 0.86);
        vec3 waterCut = mix(deepCut, topCut, pow(band, 1.25));
        float meniscus = smoothstep(0.88, 1.0, band) * 0.42;
        waterCut += vec3(0.55, 0.60, 0.64) * meniscus;
        gl_FragColor = vec4(waterCut, 1.0);
        return;
      }
      vec3 skirtCol = uIsDark > 0.5 ? vec3(0.035, 0.048, 0.062) : vec3(0.76, 0.80, 0.79);
      gl_FragColor = vec4(mix(skirtCol * 0.55, skirtCol * 1.2, band), 1.0);
      return;
    }

    float ndl = max(dot(N, L), 0.0);
    float hemi = 0.5 + 0.5 * N.y;
    float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 2.8);

    // Subtle distance fog at diorama boundaries
    float edgeFade = smoothstep(0.96, 1.44, max(abs(vWorldPos.x), abs(vWorldPos.z)));
    vec3 bgCol = uIsDark > 0.5 ? vec3(0.02, 0.032, 0.052) : vec3(0.92, 0.95, 0.94);

    if (role < 0.15) {
      // LAUT JAWA (Monochrome architectural water: 3D swells, silver specular glints & surf ripples)
      vec2 xz = vWorldPos.xz;
      float p1 = xz.x * 11.0 + xz.y * 8.5 + uTime * 2.0;
      float p2 = xz.x * 19.0 - xz.y * 15.0 + uTime * 2.65;
      float p3 = (xz.x + xz.y) * 29.0 - uTime * 3.2;
      float p4 = xz.x * 43.0 - xz.y * 37.0 + uTime * 4.1;

      // Analytical wave gradient for shimmering 3D water normals
      float dHx = cos(p1) * 0.09 + (-sin(p2)) * 0.095 + cos(p3) * 0.072 + cos(p4) * 0.042;
      float dHz = cos(p1) * 0.072 + sin(p2) * 0.075 + cos(p3) * 0.072 - cos(p4) * 0.036;
      vec3 wN = normalize(vec3(-dHx, 1.0, -dHz));

      vec3 H = normalize(L + V);
      float spec = pow(max(dot(wN, H), 0.0), 48.0);
      float broadSpec = pow(max(dot(wN, H), 0.0), 11.0);
      float wFresnel = pow(clamp(1.0 - max(dot(wN, V), 0.0), 0.0, 1.0), 3.0);
      float waveCrest = clamp(0.5 + 0.5 * (sin(p1) * 0.55 + cos(p2) * 0.45), 0.0, 1.0);

      vec3 deepSea = uIsDark > 0.5 ? vec3(0.026, 0.034, 0.044) : vec3(0.75, 0.78, 0.80);
      vec3 midSea = uIsDark > 0.5 ? vec3(0.058, 0.072, 0.088) : vec3(0.83, 0.86, 0.87);
      vec3 shallowSea = uIsDark > 0.5 ? vec3(0.088, 0.106, 0.124) : vec3(0.88, 0.90, 0.91);

      vec3 seaCol = mix(deepSea, midSea, waveCrest * 0.68);
      seaCol = mix(seaCol, shallowSea, smoothstep(0.05, 0.85, border) * 0.72);

      // Monochrome silver sky reflection + crisp white-silver glints on wave crests
      vec3 skyRef = uIsDark > 0.5 ? vec3(0.24, 0.29, 0.34) : vec3(0.95, 0.97, 0.98);
      seaCol = mix(seaCol, skyRef, wFresnel * (uIsDark > 0.5 ? 0.36 : 0.32));
      seaCol += vec3(0.45, 0.50, 0.55) * broadSpec * (uIsDark > 0.5 ? 0.22 : 0.16);
      seaCol += vec3(0.86, 0.90, 0.94) * spec * (uIsDark > 0.5 ? 0.65 : 0.55);

      // Subtle monochrome bathymetry grid underneath the waves
      float gx = smoothstep(0.955, 1.0, abs(cos(xz.x * 26.0)));
      float gz = smoothstep(0.955, 1.0, abs(cos(xz.y * 26.0)));
      vec3 gridCol = uIsDark > 0.5 ? vec3(0.22, 0.26, 0.30) : vec3(0.55, 0.58, 0.61);
      seaCol = mix(seaCol, gridCol, max(gx, gz) * 0.18);

      // Rolling monochrome surf ripples breaking softly against north coastline
      float surfPhase = border * 28.0 - uTime * 3.4 + sin(xz.x * 16.0 + xz.y * 9.0) * 1.1;
      float surfBand = smoothstep(0.45, 0.95, sin(surfPhase)) * smoothstep(0.10, 0.65, border);
      float shoreFoam = smoothstep(0.58, 0.98, border) * (0.65 + 0.35 * sin(uTime * 2.8 + xz.x * 22.0));
      vec3 foamCol = uIsDark > 0.5 ? vec3(0.58, 0.64, 0.68) : vec3(0.97, 0.98, 0.99);
      seaCol = mix(seaCol, foamCol, clamp(surfBand * 0.38 + shoreFoam * 0.45, 0.0, 0.75));

      // Raindrop concentric impact ripples across Laut Jawa during rain/storm
      if (uRain > 0.02) {
        vec2 rc = xz * 11.5;
        vec2 ri = floor(rc);
        vec2 rf = fract(rc) - 0.5;
        float h = hash12(ri);
        float age = fract(uTime * (0.85 + h * 0.55) + h * 6.28);
        vec2 dropOffset = vec2(hash12(ri + 7.1) - 0.5, hash12(ri + 13.7) - 0.5) * 0.45;
        float dist = length(rf - dropOffset);
        float rad = age * 0.42;
        float ring = smoothstep(0.055, 0.0, abs(dist - rad)) * (1.0 - age) * step(0.28, h);
        vec3 rippleCol = uIsDark > 0.5 ? vec3(0.78, 0.84, 0.88) : vec3(0.98, 0.99, 1.0);
        seaCol = mix(seaCol, rippleCol, clamp(ring * uRain * 0.68, 0.0, 0.72));
      }

      seaCol += vec3(0.32, 0.38, 0.44) * uFlash * 0.35;
      gl_FragColor = vec4(mix(seaCol, bgCol, edgeFade * 0.25), 1.0);
      return;
    }

    // Architectural topographic contour rings across elevation & stepped plateaus
    float isoFreq = 26.0;
    float isoDist = abs(fract(elev * isoFreq) - 0.5);
    float contourLine = 1.0 - smoothstep(0.03, 0.09, isoDist);
    float majorIso = 1.0 - smoothstep(0.025, 0.08, abs(fract(elev * 6.5) - 0.5));

    if (role < 0.75) {
      // NEIGHBORING REGENCIES (Bekasi, Bogor, Purwakarta, Subang)
      vec3 nLow = uIsDark > 0.5 ? vec3(0.045, 0.065, 0.09) : vec3(0.84, 0.88, 0.86);
      vec3 nPeak = uIsDark > 0.5 ? vec3(0.11, 0.17, 0.21) : vec3(0.70, 0.78, 0.74);
      vec3 col = mix(nLow, nPeak, smoothstep(0.05, 0.85, elev));
      col *= (0.58 + 0.58 * ndl + 0.2 * hemi);
      vec3 lineCol = uIsDark > 0.5 ? vec3(0.18, 0.30, 0.36) : vec3(0.56, 0.65, 0.62);
      col = mix(col, lineCol, contourLine * 0.32 + majorIso * 0.25);
      // Slight Karawang border spill light
      col += vec3(0.04, 0.55, 0.42) * pow(border, 2.0) * 0.45;
      gl_FragColor = vec4(mix(col, bgCol, edgeFade * 0.6), 1.0);
      return;
    }

    // PRIMARY TERRITORY: KABUPATEN KARAWANG
    vec3 kPlain = uIsDark > 0.5 ? vec3(0.035, 0.145, 0.115) : vec3(0.82, 0.96, 0.89);
    vec3 kMid = uIsDark > 0.5 ? vec3(0.055, 0.30, 0.22) : vec3(0.45, 0.85, 0.67);
    vec3 kPeak = uIsDark > 0.5 ? vec3(0.18, 0.78, 0.54) : vec3(0.04, 0.55, 0.38);

    vec3 terrain = mix(kPlain, kMid, smoothstep(0.12, 0.42, elev));
    terrain = mix(terrain, kPeak, smoothstep(0.42, 0.92, elev));

    // Subtle sunlit ridge & emerald atmospheric rim
    vec3 lit = terrain * (0.56 + 0.78 * ndl + 0.24 * hemi);
    // Wet surface sheen & overcast cooling during cloudy/rainy telemetry
    vec3 H = normalize(L + V);
    float wetSpec = pow(max(dot(N, H), 0.0), 28.0) * uRain * 0.24;
    lit = mix(lit, lit * (uIsDark > 0.5 ? vec3(0.76, 0.80, 0.84) : vec3(0.84, 0.87, 0.88)), uCloud * 0.34);
    lit += vec3(0.78, 0.84, 0.86) * wetSpec;
    lit += vec3(0.28, 0.34, 0.38) * uFlash * 0.35;
    lit += vec3(0.14, 0.85, 0.60) * fresnel * (uIsDark > 0.5 ? 0.35 : 0.18);

    // Crisp topographic contour steps (stronger on slopes & Sanggabuana mountain)
    vec3 isoCol = uIsDark > 0.5 ? vec3(0.24, 0.92, 0.66) : vec3(0.03, 0.45, 0.32);
    lit = mix(lit, isoCol, contourLine * 0.28 + majorIso * 0.28);

    // Illuminated Karawang border ridge / coastline edge
    vec3 rimColor = mix(vec3(0.10, 0.85, 0.60), vec3(0.18, 0.85, 0.95), smoothstep(0.15, -0.8, vWorldPos.z));
    lit += rimColor * pow(border, 1.35) * (uIsDark > 0.5 ? 0.85 : 0.55);

    // Active Zone Beacon Ring projected smoothly over the 3D hills
    if (uFocusActive > 0.5) {
      float dZone = length(vWorldPos.xz - uFocusPos);
      float halo = exp(-dZone * dZone * 16.0);
      float pulseRing = smoothstep(0.025, 0.0, abs(dZone - (0.14 + 0.03 * sin(uTime * 2.5))));
      lit += uFocusColor * (halo * 0.45 + pulseRing * 0.75);
    }

    gl_FragColor = vec4(mix(lit, bgCol, edgeFade * 0.4), 1.0);
  }
`;

const RAIN_VERTEX_SHADER = `
  attribute vec4 aDrop; // xz = position, z = initial y phase (0..1.45), w = fall speed
  attribute float aEnd; // 0.0 = top trail, 1.0 = bottom tip

  uniform mat4 uMvp;
  uniform float uTime;
  uniform float uRain;

  varying float vAlpha;

  void main() {
    float y = mod(aDrop.z - uTime * aDrop.w, 1.45) - 0.05;
    float len = mix(0.06, 0.13, uRain);
    vec3 pos = vec3(aDrop.x, y, aDrop.y);
    if (aEnd < 0.5) {
      pos += vec3(0.028 * len, len, 0.012 * len);
    }
    float skyFade = smoothstep(1.38, 1.05, pos.y) * smoothstep(-0.04, 0.08, pos.y);
    vAlpha = aEnd * skyFade;
    gl_Position = uMvp * vec4(pos, 1.0);
  }
`;

const RAIN_FRAGMENT_SHADER = `
  precision mediump float;
  uniform float uRain;
  uniform float uIsDark;
  varying float vAlpha;

  void main() {
    vec3 dropCol = uIsDark > 0.5 ? vec3(0.84, 0.88, 0.92) : vec3(0.26, 0.32, 0.38);
    float alpha = vAlpha * uRain * (uIsDark > 0.5 ? 0.42 : 0.36);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(dropCol, alpha);
  }
`;

interface BakedHeightData {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

function sampleBakedPixel(baked: BakedHeightData, u: number, v: number): { h: number; role: number; border: number } {
  const fx = clamp(u, 0, 1) * (baked.width - 1);
  const fy = clamp(v, 0, 1) * (baked.height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(baked.width - 1, x0 + 1);
  const y1 = Math.min(baked.height - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const idx = (x: number, y: number) => (y * baked.width + x) * 4;
  const i00 = idx(x0, y0);
  const i10 = idx(x1, y0);
  const i01 = idx(x0, y1);
  const i11 = idx(x1, y1);

  const bilerp = (ch: number) => {
    const top = lerp(baked.data[i00 + ch], baked.data[i10 + ch], tx);
    const bot = lerp(baked.data[i01 + ch], baked.data[i11 + ch], tx);
    return lerp(top, bot, ty) / 255.0;
  };

  // Nearest for crisp role separation, bilerp for smooth height & glow
  const nx = Math.round(fx);
  const ny = Math.round(fy);
  const ni = idx(nx, ny);
  const gVal = baked.data[ni + 1];
  const role = gVal > 200 ? 1.0 : gVal > 64 ? 0.5 : 0.0;

  return {
    h: bilerp(0),
    role,
    border: bilerp(2),
  };
}

function buildTerrainGeometry(baked: BakedHeightData, meshRes = MESH_RES) {
  const G = meshRes;
  const gridVerts = G * G;
  // Extra 4 edge skirts so the diorama looks like a solid 3D machined block
  const skirtVerts = G * 4 * 2;
  const totalVerts = gridVerts + skirtVerts;

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const meta = new Float32Array(totalVerts * 3);
  const heights = new Float32Array(gridVerts);

  for (let r = 0; r < G; r++) {
    const v = r / (G - 1);
    const wz = (v - 0.5) * 2.0;
    for (let c = 0; c < G; c++) {
      const u = c / (G - 1);
      const wx = (u - 0.5) * 2.0;
      const sample = sampleBakedPixel(baked, u, v);
      const wy = sample.role < 0.15 ? 0.0 : Math.max(sample.h * HEIGHT_SCALE, 0.026);

      const vi = r * G + c;
      heights[vi] = wy;
      pos[vi * 3 + 0] = wx;
      pos[vi * 3 + 1] = wy;
      pos[vi * 3 + 2] = wz;

      meta[vi * 3 + 0] = sample.role;
      meta[vi * 3 + 1] = sample.border;
      meta[vi * 3 + 2] = sample.h;
    }
  }

  // Smooth finite-difference 3D normals
  const stepXZ = 2.0 / (G - 1);
  for (let r = 0; r < G; r++) {
    const rm = Math.max(0, r - 1);
    const rp = Math.min(G - 1, r + 1);
    for (let c = 0; c < G; c++) {
      const cm = Math.max(0, c - 1);
      const cp = Math.min(G - 1, c + 1);

      const hL = heights[r * G + cm];
      const hR = heights[r * G + cp];
      const hU = heights[rm * G + c];
      const hD = heights[rp * G + c];

      const nx = hL - hR;
      const ny = 2.0 * stepXZ;
      const nz = hU - hD;
      const len = Math.hypot(nx, ny, nz) || 1;

      const vi = r * G + c;
      norm[vi * 3 + 0] = nx / len;
      norm[vi * 3 + 1] = ny / len;
      norm[vi * 3 + 2] = nz / len;
    }
  }

  const gridTris = (G - 1) * (G - 1) * 2;
  const skirtTris = (G - 1) * 4 * 2;
  const indices = new Uint16Array((gridTris + skirtTris) * 3);
  let ptr = 0;

  for (let r = 0; r < G - 1; r++) {
    for (let c = 0; c < G - 1; c++) {
      const a = r * G + c;
      const b = a + 1;
      const d = (r + 1) * G + c;
      const e = d + 1;
      indices[ptr++] = a;
      indices[ptr++] = d;
      indices[ptr++] = b;
      indices[ptr++] = b;
      indices[ptr++] = d;
      indices[ptr++] = e;
    }
  }

  // Add architectural diorama block skirt walls along all 4 sides
  let sv = gridVerts;
  const baseY = -0.14;
  const addSkirtWall = (edgeCoords: Array<{ r: number; c: number; nx: number; nz: number }>, flip: boolean) => {
    const startIdx = sv;
    for (const pt of edgeCoords) {
      const src = pt.r * G + pt.c;
      // Top edge vertex
      pos[sv * 3 + 0] = pos[src * 3 + 0];
      pos[sv * 3 + 1] = pos[src * 3 + 1];
      pos[sv * 3 + 2] = pos[src * 3 + 2];
      norm[sv * 3 + 0] = pt.nx;
      norm[sv * 3 + 1] = 0;
      norm[sv * 3 + 2] = pt.nz;
      meta[sv * 3 + 0] = -1.0;
      meta[sv * 3 + 1] = meta[src * 3 + 0];
      meta[sv * 3 + 2] = 0;
      sv++;

      // Bottom baseplate vertex
      pos[sv * 3 + 0] = pos[src * 3 + 0];
      pos[sv * 3 + 1] = baseY;
      pos[sv * 3 + 2] = pos[src * 3 + 2];
      norm[sv * 3 + 0] = pt.nx;
      norm[sv * 3 + 1] = 0;
      norm[sv * 3 + 2] = pt.nz;
      meta[sv * 3 + 0] = -2.0;
      meta[sv * 3 + 1] = meta[src * 3 + 0];
      meta[sv * 3 + 2] = 0;
      sv++;
    }
    for (let i = 0; i < edgeCoords.length - 1; i++) {
      const t0 = startIdx + i * 2;
      const b0 = t0 + 1;
      const t1 = t0 + 2;
      const b1 = t0 + 3;
      if (!flip) {
        indices[ptr++] = t0;
        indices[ptr++] = b0;
        indices[ptr++] = t1;
        indices[ptr++] = t1;
        indices[ptr++] = b0;
        indices[ptr++] = b1;
      } else {
        indices[ptr++] = t0;
        indices[ptr++] = t1;
        indices[ptr++] = b0;
        indices[ptr++] = t1;
        indices[ptr++] = b1;
        indices[ptr++] = b0;
      }
    }
  };

  addSkirtWall(Array.from({ length: G }, (_, c) => ({ r: 0, c, nx: 0, nz: -1 })), true);
  addSkirtWall(Array.from({ length: G }, (_, c) => ({ r: G - 1, c, nx: 0, nz: 1 })), false);
  addSkirtWall(Array.from({ length: G }, (_, r) => ({ r, c: 0, nx: -1, nz: 0 })), false);
  addSkirtWall(Array.from({ length: G }, (_, r) => ({ r, c: G - 1, nx: 1, nz: 0 })), true);

  return { pos, norm, meta, indices: indices.subarray(0, ptr) };
}

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export default function KarawangMap({ memberCount, projectCount }: KarawangMapProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerRefs = useRef<Record<string, HTMLElement | null>>({});

  const prefersReducedMotion = useReducedMotion();
  const [activeZone, setActiveZone] = useState<ZoneId>('all');
  const [orbitPaused, setOrbitPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [liveWeather, setLiveWeather] = useState<LiveWeatherState>({
    kind: 'clear',
    label: 'Cerah',
    tempC: null,
  });
  const [weatherOverride, setWeatherOverride] = useState<WeatherKind | null>(null);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  const effectiveWeather: WeatherKind = weatherOverride ?? liveWeather.kind;
  const effectiveWeatherRef = useRef<WeatherKind>(effectiveWeather);
  effectiveWeatherRef.current = effectiveWeather;

  // Target & animated camera states inside refs for 60fps zero-rerender loop
  const scrollTargetRef = useRef<CameraPose>(getScrollPose(0.25, Boolean(prefersReducedMotion)));
  const desiredPoseRef = useRef<CameraPose>({ ...scrollTargetRef.current });
  const currentPoseRef = useRef<CameraPose>({ ...scrollTargetRef.current });

  const orbitActiveRef = useRef(true);
  orbitActiveRef.current = activeZone === 'all' && !orbitPaused;
  const activeZoneRef = useRef<ZoneId>(activeZone);
  activeZoneRef.current = activeZone;
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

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

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/v1/weather.json', { signal: controller.signal })
      .then((res) => (res.ok ? (res.json() as Promise<Partial<LiveWeatherState>>) : null))
      .then((data) => {
        if (!data || !data.kind) return;
        setLiveWeather({
          kind: data.kind,
          label: data.label || 'Cerah',
          tempC: typeof data.tempC === 'number' ? data.tempC : null,
        });
      })
      .catch(() => {
        // Silent fallback when weather API is unavailable
      });
    return () => controller.abort();
  }, []);

  const cycleWeatherPreview = useCallback(() => {
    const order: Array<WeatherKind | null> = [null, 'rain', 'storm', 'cloudy', 'clear'];
    setWeatherOverride((prev) => {
      const idx = order.indexOf(prev);
      return order[(idx + 1) % order.length];
    });
  }, []);

  useEffect(() => {
    const unsub = smoothProgress.on('change', (latest) => {
      const next = getScrollPose(latest, Boolean(prefersReducedMotion));
      scrollTargetRef.current = next;
      if (orbitActiveRef.current) {
        desiredPoseRef.current = { ...next };
      }
    });
    return unsub;
  }, [prefersReducedMotion, smoothProgress]);

  const focusZone = useCallback(
    (zoneId: ZoneId) => {
      setActiveZone(zoneId);
      if (zoneId === 'all') {
        setOrbitPaused(false);
        orbitActiveRef.current = true;
        desiredPoseRef.current = { ...getScrollPose(smoothProgress.get(), Boolean(prefersReducedMotion)) };
        return;
      }
      const zone = ZONES.find((z) => z.id === zoneId);
      if (!zone) return;
      setOrbitPaused(true);
      orbitActiveRef.current = false;
      desiredPoseRef.current = { ...zone.pose };
    },
    [prefersReducedMotion, smoothProgress]
  );

  const focusPeak = useCallback(() => {
    setActiveZone('industri');
    setOrbitPaused(true);
    orbitActiveRef.current = false;
    desiredPoseRef.current = {
      yaw: 0.35,
      pitch: 0.42,
      distance: 1.55,
      targetX: -0.46,
      targetZ: 0.84,
    };
  }, []);

  const zoomBy = useCallback((delta: number) => {
    setOrbitPaused(true);
    orbitActiveRef.current = false;
    desiredPoseRef.current = {
      ...desiredPoseRef.current,
      distance: clamp(desiredPoseRef.current.distance + delta, 1.35, 3.25),
    };
  }, []);

  // Main WebGL 3D Terrain Diorama setup & render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let isSoftwareGpu = false;
    let gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) {
      isSoftwareGpu = true;
      gl = canvas.getContext('webgl', {
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
      });
    }
    if (!gl) {
      setWebglError(true);
      return;
    }
    if (!isSoftwareGpu) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      if (Boolean(navigator.webdriver) || /swiftshader|llvmpipe|softpipe|mesa offscreen|software|microsoft basic render/i.test(renderer)) {
        isSoftwareGpu = true;
      }
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setWebglError(true);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      setWebglError(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setWebglError(true);
      return;
    }

    const aPosLoc = gl.getAttribLocation(prog, 'aPos');
    const aNormLoc = gl.getAttribLocation(prog, 'aNormal');
    const aMetaLoc = gl.getAttribLocation(prog, 'aMeta');
    const uMvpLoc = gl.getUniformLocation(prog, 'uMvp');
    const uCamLoc = gl.getUniformLocation(prog, 'uCamPos');
    const uTimeLoc = gl.getUniformLocation(prog, 'uTime');
    const uIsDarkLoc = gl.getUniformLocation(prog, 'uIsDark');
    const uFocusPosLoc = gl.getUniformLocation(prog, 'uFocusPos');
    const uFocusColorLoc = gl.getUniformLocation(prog, 'uFocusColor');
    const uFocusActiveLoc = gl.getUniformLocation(prog, 'uFocusActive');
    const uRainLoc = gl.getUniformLocation(prog, 'uRain');
    const uCloudLoc = gl.getUniformLocation(prog, 'uCloud');
    const uFlashLoc = gl.getUniformLocation(prog, 'uFlash');

    // Optional GPU Rain Streak pass (ZERO CPU updates per frame)
    const rVs = compileShader(gl, gl.VERTEX_SHADER, RAIN_VERTEX_SHADER);
    const rFs = compileShader(gl, gl.FRAGMENT_SHADER, RAIN_FRAGMENT_SHADER);
    const rainProg = rVs && rFs ? gl.createProgram() : null;
    if (rainProg && rVs && rFs) {
      gl.attachShader(rainProg, rVs);
      gl.attachShader(rainProg, rFs);
      gl.linkProgram(rainProg);
    }
    const rainReady = Boolean(rainProg && gl.getProgramParameter(rainProg, gl.LINK_STATUS));
    const rDropLoc = rainReady && rainProg ? gl.getAttribLocation(rainProg, 'aDrop') : -1;
    const rEndLoc = rainReady && rainProg ? gl.getAttribLocation(rainProg, 'aEnd') : -1;
    const rMvpLoc = rainReady && rainProg ? gl.getUniformLocation(rainProg, 'uMvp') : null;
    const rTimeLoc = rainReady && rainProg ? gl.getUniformLocation(rainProg, 'uTime') : null;
    const rRainLoc = rainReady && rainProg ? gl.getUniformLocation(rainProg, 'uRain') : null;
    const rDarkLoc = rainReady && rainProg ? gl.getUniformLocation(rainProg, 'uIsDark') : null;

    const DROP_COUNT = 220;
    const rainDrops = new Float32Array(DROP_COUNT * 2 * 4);
    const rainEnds = new Float32Array(DROP_COUNT * 2);
    for (let i = 0; i < DROP_COUNT; i++) {
      // Deterministic pseudo-random spread across [-1.15, 1.15] XZ arena
      const h1 = Math.sin(i * 12.9898) * 43758.5453;
      const h2 = Math.sin(i * 78.233 + 1.7) * 28461.1234;
      const h3 = Math.sin(i * 39.425 + 4.3) * 19384.6712;
      const rx = ((h1 - Math.floor(h1)) - 0.5) * 2.25;
      const rz = ((h2 - Math.floor(h2)) - 0.5) * 2.25;
      const phaseY = (h3 - Math.floor(h3)) * 1.45;
      const speed = 1.65 + (h3 - Math.floor(h3)) * 0.75;

      const v0 = i * 2;
      const v1 = v0 + 1;
      rainDrops.set([rx, rz, phaseY, speed], v0 * 4);
      rainDrops.set([rx, rz, phaseY, speed], v1 * 4);
      rainEnds[v0] = 0.0;
      rainEnds[v1] = 1.0;
    }
    const rainDropBuf = rainReady ? gl.createBuffer() : null;
    const rainEndBuf = rainReady ? gl.createBuffer() : null;
    if (rainReady && rainDropBuf && rainEndBuf) {
      gl.bindBuffer(gl.ARRAY_BUFFER, rainDropBuf);
      gl.bufferData(gl.ARRAY_BUFFER, rainDrops, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, rainEndBuf);
      gl.bufferData(gl.ARRAY_BUFFER, rainEnds, gl.STATIC_DRAW);
    }

    let disposed = false;
    let rafId = 0;
    let ioRef: IntersectionObserver | null = null;
    let bakedRef: BakedHeightData | null = null;
    let indexCount = 0;

    const posBuf = gl.createBuffer();
    const normBuf = gl.createBuffer();
    const metaBuf = gl.createBuffer();
    const idxBuf = gl.createBuffer();

    let stageW = 900;
    let stageH = 520;
    const resizeCanvas = () => {
      const rect = stage.getBoundingClientRect();
      stageW = Math.max(1, rect.width);
      stageH = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, isSoftwareGpu ? 0.75 : 1.5);
      const w = Math.max(1, Math.floor(stageW * dpr));
      const h = Math.max(1, Math.floor(stageH * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(stage);
    resizeCanvas();

    const img = new Image();
    img.src = '/karawang-terrain.png?v=2';
    img.onload = () => {
      if (disposed) return;
      const off = document.createElement('canvas');
      off.width = img.width;
      off.height = img.height;
      const ctx = off.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, img.width, img.height);
      bakedRef = { width: img.width, height: img.height, data: imgData.data };

      const geom = buildTerrainGeometry(bakedRef, isSoftwareGpu ? 64 : 96);
      indexCount = geom.indices.length;

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geom.pos, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geom.norm, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geom.meta, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.indices, gl.STATIC_DRAW);

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      let inView = true;
      const startMs = performance.now();
      let prevTickMs = 0;
      let slowFrames = 0;
      let throttleMode = isSoftwareGpu;
      let curRain = 0;
      let curCloud = 0;
      let nextBoltSec = 4.2;
      let curFlash = 0;
      const tick = (nowMs: number) => {
        if (disposed || !inView || document.hidden) {
          rafId = 0;
          prevTickMs = 0;
          return;
        }
        if (!throttleMode && prevTickMs > 0) {
          if (nowMs - prevTickMs > 65) {
            slowFrames += 1;
            if (slowFrames >= 2) throttleMode = true;
          } else {
            slowFrames = 0;
          }
        }
        prevTickMs = nowMs;
        const tSec = (nowMs - startMs) * 0.001;

        // Smooth camera interpolation toward desired pose
        const cur = currentPoseRef.current;
        const dst = desiredPoseRef.current;
        const ease = 0.14;
        cur.yaw = lerp(cur.yaw, dst.yaw, ease);
        cur.pitch = lerp(cur.pitch, dst.pitch, ease);
        cur.distance = lerp(cur.distance, dst.distance, ease);
        cur.targetX = lerp(cur.targetX, dst.targetX, ease);
        cur.targetZ = lerp(cur.targetZ, dst.targetZ, ease);

        const dark = isDarkRef.current;
        if (dark) {
          gl.clearColor(0.02, 0.032, 0.052, 1.0);
        } else {
          gl.clearColor(0.92, 0.95, 0.94, 1.0);
        }
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const cosP = Math.cos(cur.pitch);
        const eye: [number, number, number] = [
          cur.targetX + Math.sin(cur.yaw) * cosP * cur.distance,
          0.08 + Math.sin(cur.pitch) * cur.distance,
          cur.targetZ + Math.cos(cur.yaw) * cosP * cur.distance,
        ];
        const center: [number, number, number] = [cur.targetX, 0.06, cur.targetZ];
        const aspect = canvas.width / Math.max(1, canvas.height);
        const proj = createPerspective((38 * Math.PI) / 180, aspect, 0.1, 20.0);
        const view = createLookAt(eye, center, [0, 1, 0]);
        const mvp = multiplyMat4(proj, view);

        const weather = effectiveWeatherRef.current;
        const targetRain = weather === 'storm' ? 1.0 : weather === 'rain' ? 0.84 : 0.0;
        const targetCloud = weather === 'storm' || weather === 'rain' ? 1.0 : weather === 'cloudy' ? 0.65 : 0.0;
        curRain = lerp(curRain, targetRain, 0.08);
        curCloud = lerp(curCloud, targetCloud, 0.08);
        if (weather === 'storm' && tSec > nextBoltSec) {
          curFlash = 0.42;
          nextBoltSec = tSec + 3.2 + (Math.abs(Math.sin(tSec * 7.3)) * 4.5);
        } else {
          curFlash *= 0.84;
        }

        gl.useProgram(prog);
        gl.uniformMatrix4fv(uMvpLoc, false, mvp);
        gl.uniform3fv(uCamLoc, eye);
        gl.uniform1f(uTimeLoc, tSec);
        gl.uniform1f(uIsDarkLoc, dark ? 1.0 : 0.0);
        gl.uniform1f(uRainLoc, curRain);
        gl.uniform1f(uCloudLoc, curCloud);
        gl.uniform1f(uFlashLoc, curFlash);

        const zone = ZONES.find((z) => z.id === activeZoneRef.current);
        if (zone) {
          const [zx, zz] = lonLatToWorldXZ(zone.lon, zone.lat);
          gl.uniform2f(uFocusPosLoc, zx, zz);
          gl.uniform3fv(uFocusColorLoc, zone.rgb);
          gl.uniform1f(uFocusActiveLoc, 1.0);
        } else {
          gl.uniform2f(uFocusPosLoc, 0, 0);
          gl.uniform3f(uFocusColorLoc, 0.06, 0.85, 0.56);
          gl.uniform1f(uFocusActiveLoc, 0.0);
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.enableVertexAttribArray(aPosLoc);
        gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
        gl.enableVertexAttribArray(aNormLoc);
        gl.vertexAttribPointer(aNormLoc, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
        gl.enableVertexAttribArray(aMetaLoc);
        gl.vertexAttribPointer(aMetaLoc, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
        gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);

        if (rainReady && rainProg && rainDropBuf && rainEndBuf && curRain > 0.02 && !throttleMode) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
          gl.useProgram(rainProg);
          gl.uniformMatrix4fv(rMvpLoc, false, mvp);
          gl.uniform1f(rTimeLoc, tSec);
          gl.uniform1f(rRainLoc, curRain);
          gl.uniform1f(rDarkLoc, dark ? 1.0 : 0.0);

          gl.bindBuffer(gl.ARRAY_BUFFER, rainDropBuf);
          gl.enableVertexAttribArray(rDropLoc);
          gl.vertexAttribPointer(rDropLoc, 4, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, rainEndBuf);
          gl.enableVertexAttribArray(rEndLoc);
          gl.vertexAttribPointer(rEndLoc, 1, gl.FLOAT, false, 0, 0);

          gl.drawArrays(gl.LINES, 0, DROP_COUNT * 2);
          gl.depthMask(true);
          gl.disable(gl.BLEND);
        }

        // Project 3D Terrain Pins & Territory Labels into exact screen pixels
        if (bakedRef) {
          const cssW = stageW;
          const cssH = stageH;

          const positionMarker = (id: string, lon: number, lat: number, extraY: number) => {
            const el = markerRefs.current[id];
            if (!el || !bakedRef) return;
            const u = (lon - TERRAIN_BOUNDS.minLon) / (TERRAIN_BOUNDS.maxLon - TERRAIN_BOUNDS.minLon);
            const v = (TERRAIN_BOUNDS.maxLat - lat) / (TERRAIN_BOUNDS.maxLat - TERRAIN_BOUNDS.minLat);
            const [wx, wz] = lonLatToWorldXZ(lon, lat);
            const s = sampleBakedPixel(bakedRef, u, v);
            const wy = (s.role < 0.15 ? 0.008 : Math.max(s.h * HEIGHT_SCALE, 0.026)) + extraY;
            const { sx, sy, visible } = projectToScreen(mvp, wx, wy, wz, cssW, cssH);
            if (!visible) {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
            } else {
              el.style.opacity = '1';
              el.style.pointerEvents = el.dataset.interactive === 'true' ? 'auto' : 'none';
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
            }
          };

          for (const z of ZONES) {
            positionMarker(`zone-${z.id}`, z.lon, z.lat, 0.025);
          }
          for (const lbl of AMBIENT_LABELS) {
            positionMarker(
              `lbl-${lbl.id}`,
              lbl.lon,
              lbl.lat,
              lbl.kind === 'peak' || lbl.kind === 'sea' ? 0.028 : 0.015
            );
          }
        }

        if (!throttleMode) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = 0;
        }
      };

      ioRef = new IntersectionObserver(
        (entries) => {
          inView = entries.some((entry) => entry.isIntersecting);
          if (inView && !document.hidden) {
            if (!rafId) rafId = requestAnimationFrame(tick);
          } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
            prevTickMs = 0;
          }
        },
        { threshold: 0.01 }
      );
      ioRef.observe(stage);

      rafId = requestAnimationFrame(tick);
    };
    img.onerror = () => {
      if (!disposed) setWebglError(true);
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ioRef?.disconnect();
      ro.disconnect();
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(normBuf);
      gl.deleteBuffer(metaBuf);
      gl.deleteBuffer(idxBuf);
      if (rainDropBuf) gl.deleteBuffer(rainDropBuf);
      if (rainEndBuf) gl.deleteBuffer(rainEndBuf);
      if (rainProg) gl.deleteProgram(rainProg);
      if (rVs) gl.deleteShader(rVs);
      if (rFs) gl.deleteShader(rFs);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  // Unified Pointer Gesture Handling (Desktop mouse + Mobile 1-finger Rotate/Pan + 2-finger Pinch Zoom)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const pointers = new Map<number, { x: number; y: number }>();
    let prevPinchDist = 0;

    const pauseOrbit = () => {
      orbitActiveRef.current = false;
      setOrbitPaused(true);
    };

    const onPointerDown = (e: PointerEvent) => {
      pauseOrbit();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      setIsDragging(true);
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if not supported
      }
      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId)!;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (prevPinchDist > 0) {
          const dd = (prevPinchDist - dist) * 0.008;
          desiredPoseRef.current.distance = clamp(desiredPoseRef.current.distance + dd, 1.35, 3.25);
        }
        prevPinchDist = dist;
        return;
      }

      if (pointers.size !== 1) return;

      desiredPoseRef.current.yaw -= dx * 0.0075;
      desiredPoseRef.current.pitch = clamp(desiredPoseRef.current.pitch + dy * 0.006, 0.28, 1.32);
    };

    const onPointerEnd = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) prevPinchDist = 0;
      if (pointers.size === 0) setIsDragging(false);
    };

    const preventContext = (e: MouseEvent) => e.preventDefault();

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerEnd);
    canvas.addEventListener('pointercancel', onPointerEnd);
    canvas.addEventListener('contextmenu', preventContext);

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerEnd);
      canvas.removeEventListener('pointercancel', onPointerEnd);
      canvas.removeEventListener('contextmenu', preventContext);
    };
  }, []);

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
              Diorama terrain 3D kustom dengan kontur elevasi asli Kabupaten Karawang—mulai dari pesisir Laut Jawa, lumbung padi, hingga puncak Gunung Sanggabuana.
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
          {/* Custom Zero-Watermark WebGL 3D Terrain Diorama */}
          <div
            ref={stageRef}
            className="relative min-h-[430px] overflow-hidden rounded-2xl border border-zinc-200 bg-[#05080d] shadow-sm dark:border-white/10 dark:shadow-none sm:min-h-[500px] lg:col-span-7"
          >
            {/* Top Telemetry HUD */}
            <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/90 px-2.5 py-1 text-zinc-700 shadow-sm backdrop-blur dark:border-white/15 dark:bg-zinc-950/80 dark:text-zinc-300">
                  <Waves className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                  LAUT JAWA <span className="hidden sm:inline">· KARAWANG</span> · SANGGABUANA
                </span>

                <button
                  type="button"
                  onClick={cycleWeatherPreview}
                  title="Klik untuk ganti simulasi cuaca (Live / Hujan / Petir / Mendung / Cerah)"
                  aria-label="Status cuaca realtime Karawang dan simulasi atmosfer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/90 px-2.5 py-1 text-zinc-700 shadow-sm backdrop-blur transition hover:border-emerald-500/60 hover:text-zinc-950 dark:border-white/15 dark:bg-zinc-950/80 dark:text-zinc-200 dark:hover:border-emerald-400/50"
                >
                  {effectiveWeather === 'storm' ? (
                    <CloudLightning className="h-3 w-3 text-amber-500 dark:text-amber-400" />
                  ) : effectiveWeather === 'rain' ? (
                    <CloudRain className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  ) : effectiveWeather === 'cloudy' ? (
                    <Cloud className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                  ) : (
                    <Sun className="h-3 w-3 text-amber-500 dark:text-amber-300" />
                  )}
                  <span>
                    {liveWeather.tempC !== null && !weatherOverride ? `${liveWeather.tempC}°C · ` : ''}
                    {weatherOverride
                      ? weatherOverride === 'rain'
                        ? 'SIM HUJAN'
                        : weatherOverride === 'storm'
                          ? 'SIM PETIR'
                          : weatherOverride === 'cloudy'
                            ? 'SIM MENDUNG'
                            : 'SIM CERAH'
                      : liveWeather.label}
                  </span>
                </button>
              </div>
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

            {/* Bottom Interactive Hint & Zoom Controls */}
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex items-end justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-zinc-950/80 px-2.5 py-1 font-mono text-[10px] text-zinc-300 backdrop-blur">
                <Rotate3d className="h-3 w-3 text-emerald-400" />
                Drag bebas untuk putar 3D
              </span>

              <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-zinc-950/85 p-1 shadow backdrop-blur">
                <button
                  type="button"
                  aria-label="Perbesar terrain 3D"
                  onClick={() => zoomBy(-0.28)}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Perkecil terrain 3D"
                  onClick={() => zoomBy(0.28)}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {!webglError ? (
              <>
                <canvas
                  ref={canvasRef}
                  className={`block h-full min-h-[430px] w-full touch-none select-none sm:min-h-[500px] ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                  aria-label="Diorama WebGL 3D Terrain Kabupaten Karawang"
                />

                {/* 3D Projected Territory & Peak Labels */}
                <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                  {AMBIENT_LABELS.map((lbl) =>
                    lbl.kind === 'peak' ? (
                      <button
                        key={lbl.id}
                        ref={(el) => {
                          markerRefs.current[`lbl-${lbl.id}`] = el;
                        }}
                        data-interactive="true"
                        type="button"
                        onClick={focusPeak}
                        style={{ opacity: 0 }}
                        className="absolute top-0 left-0 cursor-pointer whitespace-nowrap rounded-full border border-emerald-400/60 bg-zinc-950/85 px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider text-emerald-300 shadow-md backdrop-blur-sm transition-colors hover:bg-emerald-400 hover:text-zinc-950"
                      >
                        {lbl.text}
                      </button>
                    ) : (
                      <span
                        key={lbl.id}
                        ref={(el) => {
                          markerRefs.current[`lbl-${lbl.id}`] = el;
                        }}
                        data-interactive="false"
                        style={{ opacity: 0 }}
                        className={
                          lbl.kind === 'sea'
                            ? 'absolute top-0 left-0 whitespace-nowrap rounded-full border border-cyan-500/40 bg-cyan-950/80 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.18em] text-cyan-300 backdrop-blur-sm'
                            : 'absolute top-0 left-0 whitespace-nowrap rounded border border-white/15 bg-zinc-950/65 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold tracking-wider text-zinc-300 backdrop-blur-[2px]'
                        }
                      >
                        {lbl.text}
                      </span>
                    )
                  )}

                  {/* 3D Floating Upright Zone Pins */}
                  {ZONES.map((zone) => {
                    const isSelected = activeZone === zone.id || (activeZone === 'all' && zone.id === 'kota');
                    return (
                      <button
                        key={zone.id}
                        ref={(el) => {
                          markerRefs.current[`zone-${zone.id}`] = el;
                        }}
                        data-interactive="true"
                        type="button"
                        onClick={() => focusZone(zone.id)}
                        aria-label={`Sorot zona ${zone.label}`}
                        style={{ opacity: 0 }}
                        className="group absolute top-0 left-0 flex cursor-pointer flex-col items-center focus:outline-none"
                      >
                        <span
                          className="whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold shadow-lg backdrop-blur transition-transform duration-150 group-hover:scale-105"
                          style={{
                            borderColor: zone.color,
                            backgroundColor: isSelected
                              ? zone.color
                              : isDark
                                ? 'rgba(9, 9, 11, 0.9)'
                                : 'rgba(255, 255, 255, 0.94)',
                            color: isSelected ? '#09090b' : isDark ? '#f4f4f5' : '#18181b',
                          }}
                        >
                          {zone.label}
                        </span>
                        <span className="mt-0.5 h-5 w-0.5" style={{ backgroundColor: zone.color }} />
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: zone.color, boxShadow: `0 0 12px ${zone.color}` }}
                        />
                      </button>
                    );
                  })}
                </div>
              </>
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
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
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
                  <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-600 dark:text-zinc-400">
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
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">Developer Lokal</p>
                <p className="mt-1 font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">{memberCount}</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-white/10 dark:bg-black/40">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">Karya Terbuka</p>
                <p className="mt-1 font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">{projectCount}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
