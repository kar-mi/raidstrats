import type { Point } from '../../types';

export const ARENA_RADIUS = 100;

export const clamp01 = (u: number) => Math.max(0, Math.min(1, u));

export const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

export const lerp = (a: Point, b: Point, u: number): Point => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });

/** End of a line from a towards b: b itself, or where the ray leaves the round arena when extended. */
export function lineEnd(a: Point, b: Point, extend?: boolean): Point {
  if (!extend) return b;
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const k = a.x * ux + a.y * uy;
  const s = -k + Math.sqrt(Math.max(0, k * k + ARENA_RADIUS ** 2 - (a.x * a.x + a.y * a.y)));
  return { x: a.x + ux * s, y: a.y + uy * s };
}

function bandCorners(a: Point, b: Point, w: number): number[][] {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (w / 2), ny = (dx / len) * (w / 2);
  return [[a.x + nx, a.y + ny], [b.x + nx, b.y + ny], [b.x - nx, b.y - ny], [a.x - nx, a.y - ny]];
}

/** SVG polygon points for a band of width w running from a to b. */
export function bandPoints(a: Point, b: Point, w = 40): string {
  return bandCorners(a, b, w).map(p => p.join(',')).join(' ');
}

/** SVG polygon points for the strip of the band from a to b lying between offsets o1 and o2 from its centre line. */
export function bandStrip(a: Point, b: Point, o1: number, o2: number): string {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  return [[a, o1], [b, o1], [b, o2], [a, o2]].map(([p, o]) => `${r2((p as Point).x + nx * (o as number))},${r2((p as Point).y + ny * (o as number))}`).join(' ');
}

/** SVG path of the round arena with the band cut out; draw it with fill-rule="evenodd". */
export function outsideBandPath(a: Point, b: Point, w = 40): string {
  const R = ARENA_RADIUS;
  const [first, ...rest] = bandCorners(a, b, w);
  return `M${-R} 0A${R} ${R} 0 1 0 ${R} 0A${R} ${R} 0 1 0 ${-R} 0ZM${first.join(' ')}${rest.map(p => `L${p.join(' ')}`).join('')}Z`;
}

/**
 * The pieces of a sweeping wall at progress u: it runs ±ARENA_RADIUS around its centre, with each gap cut out.
 * Gaps are offsets along the wall from its travel path; positive is to the right of the direction of travel.
 */
export function sweepSegments(from: Point, to: Point, u: number, gaps: number[] = [], gapWidth = 16): [Point, Point][] {
  const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy) || 1;
  const n = { x: -dy / len, y: dx / len };
  const c = lerp(from, to, u);
  const at = (s: number): Point => ({ x: c.x + n.x * s, y: c.y + n.y * s });
  const holes = [...gaps].sort((p, q) => p - q);
  const out: [Point, Point][] = [];
  let start = -ARENA_RADIUS;
  for (const s of holes) {
    const lo = Math.min(s - gapWidth / 2, ARENA_RADIUS);
    if (lo > start) out.push([at(start), at(lo)]);
    start = Math.max(start, s + gapWidth / 2);
  }
  if (start < ARENA_RADIUS) out.push([at(start), at(ARENA_RADIUS)]);
  return out;
}

/** A jagged lightning polyline from a to b that jitters up to amp either side, the same every time for a given seed. */
export function boltPoints(a: Point, b: Point, amp: number, seed: number, step = 9): string {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const count = Math.max(1, Math.round(len / step));
  const pts: string[] = [];
  for (let i = 0; i <= count; i++) {
    const jitter = i === 0 || i === count ? 0 : ((i % 2 ? 1 : -1) * (0.4 + 0.6 * Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233))) * amp);
    const u = i / count;
    pts.push(`${r2(a.x + dx * u + nx * jitter)},${r2(a.y + dy * u + ny * jitter)}`);
  }
  return pts.join(' ');
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Lightning bolts for a band: along its middle, or, for an outside band, parallel lines filling the arena either side. */
export function bandBolts(a: Point, b: Point, w = 40, outside = false): string[] {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const R = ARENA_RADIUS;
  const offsets = outside ? [1, 2, 3, 4].flatMap(k => [w / 2 + 18 * k - 6, -(w / 2 + 18 * k - 6)]).filter(o => Math.abs(o) < R - 4) : [0];
  return offsets.map((o, i) => {
    // Run each bolt across the arena chord at this offset, so outside bolts don't spill past the edge.
    const half = Math.sqrt(Math.max(0, R * R - o * o)) - 2;
    const mid = { x: (a.x + b.x) / 2 + nx * o, y: (a.y + b.y) / 2 + ny * o };
    const reach = outside ? half : Math.min(half, len / 2);
    return boltPoints({ x: mid.x - ux * reach, y: mid.y - uy * reach }, { x: mid.x + ux * reach, y: mid.y + uy * reach }, outside ? 4 : Math.min(5, w / 5), i + 1);
  });
}
