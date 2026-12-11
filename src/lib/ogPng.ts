/**
 * Pure-TypeScript 1200x630 PNG generator using Web Standard CompressionStream('deflate').
 * Zero WASM or native dependencies so it runs natively on Cloudflare Workers & Pages.
 */

const WIDTH = 1200;
const HEIGHT = 630;

type RGB = readonly [number, number, number];

const ACCENT_COLORS: Record<string, RGB> = {
  emerald: [16, 185, 129],
  amber: [245, 158, 11],
  sky: [14, 165, 233],
  violet: [139, 92, 246],
  rose: [244, 63, 94],
};

// Compact 5x7 uppercase + digit + symbol glyph rows (each row is a 5-bit mask from MSB=bit4 to LSB=bit0)
const FONT_5X7: Record<string, readonly number[]> = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  a: [0, 0, 14, 1, 15, 17, 15],
  b: [16, 16, 22, 25, 17, 17, 30],
  c: [0, 0, 14, 16, 16, 17, 14],
  d: [1, 1, 13, 19, 17, 17, 15],
  e: [0, 0, 14, 17, 31, 16, 14],
  f: [6, 9, 8, 28, 8, 8, 8],
  g: [0, 15, 17, 17, 15, 1, 14],
  h: [16, 16, 22, 25, 17, 17, 17],
  i: [4, 0, 12, 4, 4, 4, 14],
  j: [2, 0, 6, 2, 2, 18, 12],
  k: [16, 16, 18, 20, 24, 20, 18],
  l: [12, 4, 4, 4, 4, 4, 14],
  m: [0, 0, 26, 21, 21, 17, 17],
  n: [0, 0, 22, 25, 17, 17, 17],
  o: [0, 0, 14, 17, 17, 17, 14],
  p: [0, 30, 17, 17, 30, 16, 16],
  q: [0, 15, 17, 17, 15, 1, 1],
  r: [0, 0, 22, 25, 16, 16, 16],
  s: [0, 0, 15, 16, 14, 1, 30],
  t: [8, 8, 28, 8, 8, 9, 6],
  u: [0, 0, 17, 17, 17, 19, 13],
  v: [0, 0, 17, 17, 17, 10, 4],
  w: [0, 0, 17, 17, 21, 21, 10],
  x: [0, 0, 17, 10, 4, 10, 17],
  y: [0, 17, 17, 17, 15, 1, 14],
  z: [0, 0, 31, 2, 4, 8, 31],
  '0': [14, 17, 19, 21, 25, 17, 14],
  '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 2, 4, 8, 31],
  '3': [30, 1, 1, 14, 1, 1, 30],
  '4': [2, 6, 10, 18, 31, 2, 2],
  '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [6, 8, 16, 30, 17, 17, 14],
  '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14],
  '9': [14, 17, 17, 15, 1, 2, 12],
  '-': [0, 0, 0, 31, 0, 0, 0],
  _: [0, 0, 0, 0, 0, 0, 31],
  '.': [0, 0, 0, 0, 0, 12, 12],
  ',': [0, 0, 0, 0, 0, 4, 8],
  ':': [0, 12, 12, 0, 12, 12, 0],
  ';': [0, 12, 12, 0, 12, 4, 8],
  '/': [1, 2, 2, 4, 8, 8, 16],
  '\\': [16, 8, 8, 4, 2, 2, 1],
  '!': [4, 4, 4, 4, 4, 0, 4],
  '?': [14, 17, 1, 2, 4, 0, 4],
  '#': [10, 10, 31, 10, 31, 10, 10],
  '@': [14, 17, 23, 21, 23, 16, 14],
  '+': [0, 4, 4, 31, 4, 4, 0],
  '&': [12, 18, 20, 8, 21, 18, 13],
  '(': [2, 4, 8, 8, 8, 4, 2],
  ')': [8, 4, 2, 2, 2, 4, 8],
  '[': [14, 8, 8, 8, 8, 8, 14],
  ']': [14, 2, 2, 2, 2, 2, 14],
  '>': [16, 8, 4, 2, 4, 8, 16],
  '<': [2, 4, 8, 16, 8, 4, 2],
  '^': [4, 10, 17, 0, 0, 0, 0],
  '*': [0, 17, 10, 31, 10, 17, 0],
  '=': [0, 0, 31, 0, 31, 0, 0],
  "'": [4, 4, 8, 0, 0, 0, 0],
  '"': [10, 10, 0, 0, 0, 0, 0],
  '|': [4, 4, 4, 4, 4, 4, 4],
};

class Canvas {
  readonly data = new Uint8Array(WIDTH * HEIGHT * 4);

  fill(r: number, g: number, b: number): void {
    for (let i = 0; i < this.data.length; i += 4) {
      this.data[i] = r;
      this.data[i + 1] = g;
      this.data[i + 2] = b;
      this.data[i + 3] = 255;
    }
  }

  blendPixel(x: number, y: number, r: number, g: number, b: number, alpha: number): void {
    if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT || alpha <= 0) return;
    const idx = (y * WIDTH + x) * 4;
    if (alpha >= 255) {
      this.data[idx] = r;
      this.data[idx + 1] = g;
      this.data[idx + 2] = b;
      return;
    }
    const a = alpha / 255;
    const inv = 1 - a;
    this.data[idx] = Math.round(this.data[idx] * inv + r * a);
    this.data[idx + 1] = Math.round(this.data[idx + 1] * inv + g * a);
    this.data[idx + 2] = Math.round(this.data[idx + 2] * inv + b * a);
  }

  fillRect(x: number, y: number, w: number, h: number, color: RGB, alpha = 255): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(WIDTH, Math.floor(x + w));
    const y1 = Math.min(HEIGHT, Math.floor(y + h));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.blendPixel(px, py, color[0], color[1], color[2], alpha);
      }
    }
  }

  fillRoundedRect(x: number, y: number, w: number, h: number, radius: number, color: RGB, alpha = 255): void {
    const r = Math.min(radius, Math.floor(w / 2), Math.floor(h / 2));
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(WIDTH, Math.floor(x + w));
    const y1 = Math.min(HEIGHT, Math.floor(y + h));
    const rSq = r * r;

    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        let inside = true;
        if (px < x + r && py < y + r) {
          const dx = x + r - px;
          const dy = y + r - py;
          inside = dx * dx + dy * dy <= rSq;
        } else if (px >= x + w - r && py < y + r) {
          const dx = px - (x + w - r - 1);
          const dy = y + r - py;
          inside = dx * dx + dy * dy <= rSq;
        } else if (px < x + r && py >= y + h - r) {
          const dx = x + r - px;
          const dy = py - (y + h - r - 1);
          inside = dx * dx + dy * dy <= rSq;
        } else if (px >= x + w - r && py >= y + h - r) {
          const dx = px - (x + w - r - 1);
          const dy = py - (y + h - r - 1);
          inside = dx * dx + dy * dy <= rSq;
        }
        if (inside) {
          this.blendPixel(px, py, color[0], color[1], color[2], alpha);
        }
      }
    }
  }

  strokeRoundedRect(
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    color: RGB,
    alpha = 255
  ): void {
    const r = Math.min(radius, Math.floor(w / 2), Math.floor(h / 2));
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(WIDTH, Math.floor(x + w));
    const y1 = Math.min(HEIGHT, Math.floor(y + h));
    const rSqOuter = r * r;
    const rSqInner = Math.max(0, r - 2) * Math.max(0, r - 2);

    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        let onEdge = false;
        const inCornerTL = px < x + r && py < y + r;
        const inCornerTR = px >= x + w - r && py < y + r;
        const inCornerBL = px < x + r && py >= y + h - r;
        const inCornerBR = px >= x + w - r && py >= y + h - r;

        if (inCornerTL || inCornerTR || inCornerBL || inCornerBR) {
          const cx = inCornerTL || inCornerBL ? x + r : x + w - r - 1;
          const cy = inCornerTL || inCornerTR ? y + r : y + h - r - 1;
          const distSq = (px - cx) * (px - cx) + (py - cy) * (py - cy);
          onEdge = distSq <= rSqOuter && distSq >= rSqInner;
        } else if (px === x0 || px === x1 - 1 || py === y0 || py === y1 - 1) {
          onEdge = true;
        }
        if (onEdge) {
          this.blendPixel(px, py, color[0], color[1], color[2], alpha);
        }
      }
    }
  }

  drawRadialGlow(cx: number, cy: number, radius: number, color: RGB, maxAlpha: number): void {
    const x0 = Math.max(0, Math.floor(cx - radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const x1 = Math.min(WIDTH, Math.ceil(cx + radius));
    const y1 = Math.min(HEIGHT, Math.ceil(cy + radius));
    const rSq = radius * radius;
    for (let py = y0; py < y1; py++) {
      const dy = py - cy;
      for (let px = x0; px < x1; px++) {
        const dx = px - cx;
        const dSq = dx * dx + dy * dy;
        if (dSq >= rSq) continue;
        const falloff = 1 - Math.sqrt(dSq) / radius;
        const a = Math.round(maxAlpha * falloff * falloff);
        if (a > 0) this.blendPixel(px, py, color[0], color[1], color[2], a);
      }
    }
  }

  drawText(
    text: string,
    x: number,
    y: number,
    scale: number,
    color: RGB,
    opts?: { bold?: boolean; alpha?: number; alignRight?: boolean }
  ): number {
    const clean = text.replace(/[^\x20-\x7e]/g, ' ');
    const charStep = 6 * scale;
    const totalW = clean.length * charStep - scale;
    const startX = opts?.alignRight ? Math.round(x - totalW) : Math.round(x);
    const alpha = opts?.alpha ?? 255;

    for (let idx = 0; idx < clean.length; idx++) {
      const ch = clean[idx];
      const glyph = FONT_5X7[ch] ?? FONT_5X7[ch.toUpperCase()] ?? FONT_5X7[' '];
      const gx = startX + idx * charStep;
      for (let row = 0; row < 7; row++) {
        const mask = glyph[row];
        if (!mask) continue;
        for (let col = 0; col < 5; col++) {
          if ((mask & (1 << (4 - col))) === 0) continue;
          const px = gx + col * scale;
          const py = y + row * scale;
          this.fillRect(px, py, scale, scale, color, alpha);
          if (opts?.bold) {
            this.fillRect(px + 1, py, scale, scale, color, Math.round(alpha * 0.7));
          }
        }
      }
    }
    return startX + totalW;
  }

  drawPill(
    label: string,
    x: number,
    y: number,
    scale: number,
    bg: RGB,
    border: RGB,
    textCol: RGB,
    bgAlpha = 255
  ): number {
    const clean = label.replace(/[^\x20-\x7e]/g, ' ').trim();
    const padX = 16;
    const padY = 10;
    const textW = Math.max(1, clean.length) * 6 * scale - scale;
    const pillW = textW + padX * 2;
    const pillH = 7 * scale + padY * 2;
    this.fillRoundedRect(x, y, pillW, pillH, Math.round(pillH / 2), bg, bgAlpha);
    this.strokeRoundedRect(x, y, pillW, pillH, Math.round(pillH / 2), border, 200);
    this.drawText(clean, x + padX, y + padY, scale, textCol, { bold: true });
    return x + pillW;
  }
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const normalized = text.replace(/[^\x20-\x7e]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  const words = normalized.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length >= maxLines) {
        current = '';
        break;
      }
      current = word.slice(0, maxChars);
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && normalized.length > lines.join(' ').length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, Math.max(3, maxChars - 3))}...`;
  }
  return lines;
}

function clampLabel(text: string, maxChars: number): string {
  const clean = text.replace(/[^\x20-\x7e]/g, ' ').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(3, maxChars - 3))}...`;
}

// CRC-32 table for PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, payload: Uint8Array): Uint8Array {
  const out = new Uint8Array(8 + payload.length + 4);
  const view = new DataView(out.buffer);
  view.setUint32(0, payload.length, false);
  out[4] = type.charCodeAt(0);
  out[5] = type.charCodeAt(1);
  out[6] = type.charCodeAt(2);
  out[7] = type.charCodeAt(3);
  out.set(payload, 8);
  const crc = crc32(out.subarray(4, 8 + payload.length));
  view.setUint32(8 + payload.length, crc, false);
  return out;
}

async function encodePng(canvas: Canvas): Promise<Uint8Array> {
  const stride = WIDTH * 4 + 1;
  const raw = new Uint8Array(stride * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter type None
    raw.set(canvas.data.subarray(y * WIDTH * 4, (y + 1) * WIDTH * 4), rowStart + 1);
  }

  const cs = new CompressionStream('deflate');
  const writer = cs.writable.getWriter();
  writer.write(raw);
  writer.close();
  const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, WIDTH, false);
  ihdrView.setUint32(4, HEIGHT, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const c1 = pngChunk('IHDR', ihdr);
  const c2 = pngChunk('IDAT', compressed);
  const c3 = pngChunk('IEND', new Uint8Array(0));

  const finalBuf = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
  let offset = 0;
  for (const part of [sig, c1, c2, c3]) {
    finalBuf.set(part, offset);
    offset += part.length;
  }
  return finalBuf;
}

function paintCardBackdrop(canvas: Canvas, accent: RGB): void {
  canvas.fill(9, 9, 13);
  canvas.drawRadialGlow(180, 120, 420, accent, 52);
  canvas.drawRadialGlow(1050, 520, 360, accent, 38);

  // Subtle dot grid
  for (let y = 36; y < HEIGHT - 24; y += 28) {
    for (let x = 36; x < WIDTH - 24; x += 28) {
      canvas.blendPixel(x, y, 255, 255, 255, 18);
    }
  }

  // Outer card frame
  canvas.fillRoundedRect(44, 40, WIDTH - 88, HEIGHT - 80, 24, [15, 17, 23], 235);
  canvas.strokeRoundedRect(44, 40, WIDTH - 88, HEIGHT - 80, 24, [45, 50, 65], 255);
  canvas.fillRect(68, 40, WIDTH - 136, 4, accent, 220);
}

export async function renderProjectOgPng(input: {
  name: string;
  slug: string;
  tagline: string;
  authorUsername?: string | null;
  topicLabel: string;
  accentId?: string;
  version?: string | null;
  rank?: number | null;
  upvotes?: number;
  techStack?: string;
}): Promise<Uint8Array> {
  const accent = ACCENT_COLORS[input.accentId || 'emerald'] ?? ACCENT_COLORS.emerald;
  const canvas = new Canvas();
  paintCardBackdrop(canvas, accent);

  // Top telemetry header row
  let nextX = canvas.drawPill(
    'KARAWANGDEV // LANDING',
    84,
    78,
    2,
    [24, 24, 27],
    [63, 63, 70],
    [228, 228, 231]
  );
  nextX = canvas.drawPill(
    input.topicLabel.toUpperCase(),
    nextX + 12,
    78,
    2,
    [16, 40, 34],
    accent,
    accent
  );
  if (input.version) {
    canvas.drawPill(input.version, nextX + 12, 78, 2, [24, 24, 27], [63, 63, 70], [212, 212, 216]);
  }

  // Right top Rank/Upvote telemetry pill
  if (input.rank && input.rank > 0) {
    const rankStr = `RANK #${String(input.rank).padStart(2, '0')} | ^ ${input.upvotes ?? 0}`;
    const pillEstW = rankStr.length * 12 + 32;
    canvas.drawPill(
      rankStr,
      WIDTH - 84 - pillEstW,
      78,
      2,
      [35, 25, 10],
      [245, 158, 11],
      [252, 211, 77]
    );
  }

  // Main project title (scaled bold)
  const titleLines = wrapText(input.name, 26, 2);
  let cursorY = 160;
  for (const line of titleLines) {
    canvas.drawText(line, 84, cursorY, 7, [250, 250, 250], { bold: true });
    cursorY += 66;
  }

  // Tagline
  cursorY += 16;
  const tagLines = wrapText(input.tagline || 'Open-source showcase project by KarawangDev.', 56, 3);
  for (const line of tagLines) {
    canvas.drawText(line, 84, cursorY, 3, [161, 161, 170]);
    cursorY += 32;
  }

  // Bottom bar divider
  canvas.fillRect(84, HEIGHT - 134, WIDTH - 168, 1, [39, 39, 48], 255);

  const authorText = input.authorUsername ? `BY @${input.authorUsername.toUpperCase()}` : 'KARAWANGDEV SHOWCASE';
  const stackClean = clampLabel(input.techStack || 'OPEN SOURCE', 28).toUpperCase();
  canvas.drawText(`${authorText}  |  ${stackClean}`, 84, HEIGHT - 104, 2, [212, 212, 216]);
  canvas.drawText(`karawangdev.com/p/${clampLabel(input.slug, 28)}`, WIDTH - 84, HEIGHT - 104, 2, accent, {
    bold: true,
    alignRight: true,
  });

  return encodePng(canvas);
}

export async function renderMemberOgPng(input: {
  memberCode: string;
  tierLabel: string;
  isGenesis: boolean;
  displayName: string;
  username: string;
  roleZone: string;
  archetypeTitle: string;
  vibe: string;
  projectCount: number;
  totalUpvotes: number;
  builderRank?: number | null;
  builderScore?: number | null;
}): Promise<Uint8Array> {
  const accent: RGB = input.isGenesis ? ACCENT_COLORS.amber : ACCENT_COLORS.emerald;
  const canvas = new Canvas();
  paintCardBackdrop(canvas, accent);

  // Header
  const afterBrand = canvas.drawPill(
    'KARAWANGDEV // DEVELOPER PASS',
    84,
    78,
    2,
    [24, 24, 27],
    [63, 63, 70],
    [228, 228, 231]
  );
  canvas.drawPill(
    input.tierLabel.toUpperCase(),
    afterBrand + 12,
    78,
    2,
    input.isGenesis ? [45, 26, 8] : [16, 40, 34],
    accent,
    accent
  );

  // Serial box top right
  canvas.fillRoundedRect(WIDTH - 274, 72, 190, 74, 14, [24, 26, 34], 255);
  canvas.strokeRoundedRect(WIDTH - 274, 72, 190, 74, 14, accent, 180);
  canvas.drawText('MEMBER ID', WIDTH - 252, 86, 2, [161, 161, 170]);
  canvas.drawText(clampLabel(input.memberCode, 10), WIDTH - 252, 110, 4, accent, { bold: true });

  // Member Identity
  canvas.drawText(clampLabel(input.displayName, 20), 84, 176, 7, [250, 250, 250], { bold: true });
  canvas.drawText(`@${clampLabel(input.username, 28)}`, 84, 246, 4, accent, { bold: true });
  canvas.drawText(clampLabel(input.roleZone, 52), 84, 294, 3, [161, 161, 170]);

  // Archetype + Vibe Pills
  const afterArch = canvas.drawPill(
    input.archetypeTitle.toUpperCase(),
    84,
    348,
    2,
    [20, 35, 30],
    accent,
    accent
  );
  canvas.drawPill(
    input.vibe.toUpperCase(),
    afterArch + 12,
    348,
    2,
    [35, 25, 10],
    [245, 158, 11],
    [252, 211, 77]
  );

  // Bottom bar divider
  canvas.fillRect(84, HEIGHT - 134, WIDTH - 168, 1, [39, 39, 48], 255);

  const statsStr = [
    `${input.projectCount} PROJECTS`,
    `${input.totalUpvotes} UPVOTES`,
    ...(input.builderRank ? [`RANK #${String(input.builderRank).padStart(2, '0')} (${input.builderScore ?? 0} PTS)`] : []),
  ].join('  |  ');

  canvas.drawText(statsStr, 84, HEIGHT - 104, 2, [228, 228, 231]);
  canvas.drawText(`karawangdev.com/u/${clampLabel(input.username, 22)}`, WIDTH - 84, HEIGHT - 104, 2, accent, {
    bold: true,
    alignRight: true,
  });

  return encodePng(canvas);
}
