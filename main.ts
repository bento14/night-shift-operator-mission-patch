// Night Shift Operator — retro-futuristic mission patch.
// One iconic emblem: a robot-owl operator (huge visor eyes, headset, mic boom)
// silhouetted against a striped amber moon-disc, ringed by a teal orbit.
// Six-colour palette, bold shapes only, so it reads at sleeve-patch size.
// Pure Node stdlib: hand-rolled rasteriser (2x supersampled) + PNG encoder.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const SS = 2;                 // supersample factor
const SIZE = 1024;            // final image is 1024x1024
const W = SIZE * SS;
const px = new Uint8Array(W * W * 3);

type RGB = [number, number, number];
const NAVY: RGB = [10, 15, 46];      // #0A0F2E deep night
const INDIGO: RGB = [27, 35, 80];    // #1B2350 inner field
const CREAM: RGB = [244, 233, 208];  // #F4E9D0
const ORANGE: RGB = [255, 122, 41];  // #FF7A29
const AMBER: RGB = [255, 194, 75];   // #FFC24B
const TEAL: RGB = [46, 196, 182];    // #2EC4B6

function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= W) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}

// All shape coordinates below are in 1024-design units; SS scales them.
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.round(x * SS), y0 = Math.round(y * SS);
  const x1 = Math.round((x + w) * SS), y1 = Math.round((y + h) * SS);
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) set(i, j, c);
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  const R = r * SS, CX = cx * SS, CY = cy * SS;
  const x0 = Math.floor(CX - R), x1 = Math.ceil(CX + R);
  const y0 = Math.floor(CY - R), y1 = Math.ceil(CY + R);
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++) {
      const dx = i - CX, dy = j - CY;
      if (dx * dx + dy * dy <= R * R) set(i, j, c);
    }
}

function ring(cx: number, cy: number, r: number, width: number, c: RGB): void {
  const CX = cx * SS, CY = cy * SS;
  const ro = (r + width / 2) * SS, ri = (r - width / 2) * SS;
  const x0 = Math.floor(CX - ro), x1 = Math.ceil(CX + ro);
  const y0 = Math.floor(CY - ro), y1 = Math.ceil(CY + ro);
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++) {
      const dx = i - CX, dy = j - CY, d2 = dx * dx + dy * dy;
      if (d2 <= ro * ro && d2 >= ri * ri) set(i, j, c);
    }
}

// Thick arc: angles in degrees, 0 = east, increasing clockwise (screen y down).
function arc(cx: number, cy: number, r: number, width: number,
             a0: number, a1: number, c: RGB): void {
  const CX = cx * SS, CY = cy * SS;
  const ro = (r + width / 2) * SS, ri = (r - width / 2) * SS;
  const x0 = Math.floor(CX - ro), x1 = Math.ceil(CX + ro);
  const y0 = Math.floor(CY - ro), y1 = Math.ceil(CY + ro);
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++) {
      const dx = i - CX, dy = j - CY, d2 = dx * dx + dy * dy;
      if (d2 > ro * ro || d2 < ri * ri) continue;
      let a = Math.atan2(dy, dx) * 180 / Math.PI;
      if (a < a0) a += 360;
      if (a >= a0 && a <= a1) set(i, j, c);
    }
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  const CX = cx * SS, CY = cy * SS, RX = rx * SS, RY = ry * SS;
  const x0 = Math.floor(CX - RX), x1 = Math.ceil(CX + RX);
  const y0 = Math.floor(CY - RY), y1 = Math.ceil(CY + RY);
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++) {
      const dx = (i - CX) / RX, dy = (j - CY) / RY;
      if (dx * dx + dy * dy <= 1) set(i, j, c);
    }
}

function polygon(points: Array<[number, number]>, c: RGB): void {
  const pts = points.map(([x, y]): [number, number] => [x * SS, y * SS]);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  for (let j = Math.floor(minY); j <= Math.ceil(maxY); j++)
    for (let i = Math.floor(minX); i <= Math.ceil(maxX); i++) {
      let inside = false;
      for (let k = 0, m = pts.length - 1; k < pts.length; m = k++) {
        const [xk, yk] = pts[k], [xm, ym] = pts[m];
        if ((yk > j) !== (ym > j) &&
            i < (xm - xk) * (j - yk) / (ym - yk) + xk) inside = !inside;
      }
      if (inside) set(i, j, c);
    }
}

function thickLine(x0: number, y0: number, x1: number, y1: number,
                   width: number, c: RGB): void {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * SS);
  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 0 : s / steps;
    disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, width / 2, c);
  }
}

function roundedRect(x: number, y: number, w: number, h: number,
                     r: number, c: RGB): void {
  fillRect(x + r, y, w - 2 * r, h, c);
  fillRect(x, y + r, w, h - 2 * r, c);
  disc(x + r, y + r, r, c); disc(x + w - r, y + r, r, c);
  disc(x + r, y + h - r, r, c); disc(x + w - r, y + h - r, r, c);
}

// Four-point sparkle star.
function sparkle(cx: number, cy: number, r: number, c: RGB): void {
  const k = r * 0.22;
  polygon([[cx, cy - r], [cx + k, cy - k], [cx + r, cy], [cx + k, cy + k],
           [cx, cy + r], [cx - k, cy + k], [cx - r, cy], [cx - k, cy - k]], c);
}

// Rotated ellipse ring (the orbit), optionally only a parametric span.
function orbitRing(cx: number, cy: number, a: number, b: number,
                   rotDeg: number, width: number, c: RGB,
                   t0 = 0, t1 = Math.PI * 2): void {
  const rot = rotDeg * Math.PI / 180;
  const cosR = Math.cos(rot), sinR = Math.sin(rot);
  const steps = 720;
  for (let s = 0; s <= steps; s++) {
    const t = t0 + (t1 - t0) * s / steps;
    const ex = a * Math.cos(t), ey = b * Math.sin(t);
    disc(cx + ex * cosR - ey * sinR, cy + ex * sinR + ey * cosR, width / 2, c);
  }
}

// ---- 5x7 bitmap lettering (only the glyphs the patch uses) ----
const GLYPHS: Record<string, string[]> = {
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
};

// One glyph centred at (cx, cy), rotated by rotDeg, cell = design units per pixel.
function glyph(ch: string, cx: number, cy: number, cell: number,
               rotDeg: number, c: RGB): void {
  const rows = GLYPHS[ch];
  if (!rows) return;
  const rot = rotDeg * Math.PI / 180;
  const cosR = Math.cos(rot), sinR = Math.sin(rot);
  const place = (lx: number, ly: number): [number, number] =>
    [cx + lx * cosR - ly * sinR, cy + lx * sinR + ly * cosR];
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++) {
      if (rows[r][col] !== "#") continue;
      const lx = (col - 2) * cell, ly = (r - 3) * cell, h = cell / 2 + 0.4;
      polygon([place(lx - h, ly - h), place(lx + h, ly - h),
               place(lx + h, ly + h), place(lx - h, ly + h)], c);
    }
}

// Lettering along the patch band. Top text reads left-to-right over the top;
// bottom text reads left-to-right under the bottom (never upside down).
function arcText(text: string, radius: number, cell: number,
                 stepDeg: number, top: boolean, c: RGB): void {
  const n = text.length;
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * stepDeg;
    const angDeg = top ? -90 + off : 90 - off;
    const ang = angDeg * Math.PI / 180;
    const cx = 512 + radius * Math.cos(ang);
    const cy = 512 + radius * Math.sin(ang);
    glyph(text[i], cx, cy, cell, top ? angDeg + 90 : angDeg - 90, c);
  }
}

// ============================ compose ============================
fillRect(0, 0, SIZE, SIZE, NAVY);

// sparse stars outside the patch
const outerStars: Array<[number, number, number]> = [
  [70, 90, 10], [950, 70, 12], [90, 940, 12], [955, 945, 10],
  [180, 40, 6], [850, 985, 6], [40, 480, 7], [985, 520, 7],
];
for (const [x, y, r] of outerStars) sparkle(x, y, r, TEAL);

// patch body: cream rim, orange pinstripe, navy lettering band, indigo field
disc(512, 512, 484, CREAM);
disc(512, 512, 466, ORANGE);
disc(512, 512, 452, NAVY);
disc(512, 512, 358, INDIGO);
ring(512, 512, 358, 6, CREAM);

// stars inside the field (kept clear of the emblem)
const innerStars: Array<[number, number, number, RGB]> = [
  [240, 300, 13, CREAM], [790, 285, 11, TEAL], [215, 640, 10, TEAL],
  [815, 655, 13, CREAM], [330, 205, 8, AMBER], [700, 195, 8, CREAM],
];
for (const [x, y, r, c] of innerStars) sparkle(x, y, r, c);

// amber moon-disc behind the head, retro stripe cuts across its lower half.
// Disc is deliberately wider than the head so the amber halo and stripes
// frame the navy silhouette instead of hiding behind it.
disc(512, 472, 264, AMBER);
const stripes: Array<[number, number]> = [[600, 10], [634, 14], [674, 19], [720, 25]];
for (const [y, h] of stripes) {
  // clip each stripe to the disc by drawing row spans inside its chord
  for (let yy = y; yy < y + h; yy += 2) {
    const dy = yy - 472;
    const half = Math.sqrt(Math.max(0, 264 * 264 - dy * dy));
    fillRect(512 - half, yy, half * 2, 2.2, INDIGO);
  }
}

// orbit ring behind the head
orbitRing(512, 505, 302, 104, -18, 15, TEAL);

// ---- robot-owl head: navy silhouette over the amber disc ----
// cream rim first, so the navy head never merges into the indigo field
polygon([[356, 252], [448, 352], [332, 432]], NAVY);   // left ear tuft
polygon([[668, 252], [576, 352], [692, 432]], NAVY);   // right ear tuft
ellipse(512, 500, 194, 209, CREAM);
ellipse(512, 500, 185, 200, NAVY);

// cream brow chevrons, inner ends low — a determined operator glare,
// not the worried slope of the first draft
polygon([[372, 374], [484, 408], [476, 442], [384, 410]], CREAM);
polygon([[652, 374], [540, 408], [548, 442], [640, 410]], CREAM);

// huge visor eyes
for (const ex of [440, 584]) {
  disc(ex, 486, 55, TEAL);
  disc(ex, 486, 26, NAVY);
  disc(ex - 15, 469, 10, CREAM);
}

// orange beak diamond
polygon([[512, 534], [552, 576], [512, 624], [472, 576]], ORANGE);
polygon([[512, 556], [532, 577], [512, 600], [492, 577]], AMBER);

// collar chevron under the beak
polygon([[436, 644], [512, 694], [588, 644], [588, 684], [512, 734], [436, 684]], TEAL);

// headset: cream band over the crown, orange ear cups, mic boom
arc(512, 500, 210, 30, 185, 355, CREAM);
roundedRect(283, 446, 62, 128, 28, ORANGE);
roundedRect(679, 446, 62, 128, 28, ORANGE);
roundedRect(301, 478, 26, 64, 13, NAVY);
roundedRect(697, 478, 26, 64, 13, NAVY);
thickLine(706, 560, 618, 634, 17, CREAM);
disc(601, 641, 21, ORANGE);
disc(601, 641, 9, NAVY);

// antenna with a beacon tip, kept inside the field so it never
// collides with the lettering band (a crescent there read as a hole)
thickLine(512, 306, 512, 240, 15, CREAM);
disc(512, 222, 23, ORANGE);
disc(512, 222, 10, CREAM);

// orbit ring front span crosses in front of the collar, satellite on it
orbitRing(512, 505, 302, 104, -18, 15, TEAL, Math.PI * 0.08, Math.PI * 0.92);
disc(800, 392, 25, CREAM);
disc(800, 392, 11, ORANGE);

// ---- lettering on the band ----
arcText("NIGHT SHIFT", 405, 9.5, 8.6, true, CREAM);
arcText("OPERATOR", 405, 9.5, 8.6, false, AMBER);
sparkle(512 - 405, 512, 17, ORANGE);
sparkle(512 + 405, 512, 17, ORANGE);

// ============================ PNG out ============================
// box-downsample SSxSS -> 1024x1024 (anti-aliased edges)
const out = Buffer.alloc(SIZE * SIZE * 3);
for (let y = 0; y < SIZE; y++)
  for (let x = 0; x < SIZE; x++) {
    let r = 0, g = 0, b = 0;
    for (let dy = 0; dy < SS; dy++)
      for (let dx = 0; dx < SS; dx++) {
        const i = ((y * SS + dy) * W + x * SS + dx) * 3;
        r += px[i]; g += px[i + 1]; b += px[i + 2];
      }
    const o = (y * SIZE + x) * 3, n = SS * SS;
    out[o] = Math.round(r / n); out[o + 1] = Math.round(g / n);
    out[o + 2] = Math.round(b / n);
  }

const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolour
const raw = Buffer.alloc(SIZE * (SIZE * 3 + 1));
for (let y = 0; y < SIZE; y++)
  out.copy(raw, y * (SIZE * 3 + 1) + 1, y * SIZE * 3, (y + 1) * SIZE * 3);
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const dest = process.argv[2] ?? "/output/entry.png";
mkdirSync(dirname(dest), { recursive: true });
writeFileSync(dest, png);
console.log(`wrote ${dest} ${png.length} bytes ${SIZE}x${SIZE}`);
