import type { Point } from '../../types';

export const ARENA_RADIUS = 100;

export const clamp01 = (u: number) => Math.max(0, Math.min(1, u));

export const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

export const lerp = (a: Point, b: Point, u: number): Point => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });

const r2 = (v: number) => Math.round(v * 100) / 100;

/** The segment from a to b: its length, unit direction (ux, uy) and unit normal (nx, ny), which points to the right of travel. */
function axis(a: Point, b: Point) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  return { dx, dy, len, ux: dx / len, uy: dy / len, nx: -dy / len, ny: dx / len };
}

/** The line through a and b stretched by `by` past both ends. */
export function stretch(a: Point, b: Point, by: number): [Point, Point] {
  const { ux, uy } = axis(a, b);
  return [{ x: a.x - ux * by, y: a.y - uy * by }, { x: b.x + ux * by, y: b.y + uy * by }];
}

/** End of a line from a towards b: b itself, or where the ray leaves the round arena when extended. */
export function lineEnd(a: Point, b: Point, extend?: boolean): Point {
  if (!extend) return b;
  const { ux, uy } = axis(a, b);
  const k = a.x * ux + a.y * uy;
  const s = -k + Math.sqrt(Math.max(0, k * k + ARENA_RADIUS ** 2 - (a.x * a.x + a.y * a.y)));
  return { x: a.x + ux * s, y: a.y + uy * s };
}

/** Corners of the strip of the band from a to b lying between offsets o1 and o2 from its centre line. */
function stripCorners(a: Point, b: Point, o1: number, o2: number): Point[] {
  const { nx, ny } = axis(a, b);
  return ([[a, o1], [b, o1], [b, o2], [a, o2]] as const).map(([p, o]) => ({ x: p.x + nx * o, y: p.y + ny * o }));
}

const bandCorners = (a: Point, b: Point, w: number) => stripCorners(a, b, w / 2, -w / 2);

/** SVG polygon points for a band of width w running from a to b. */
export function bandPoints(a: Point, b: Point, w = 40): string {
  return bandCorners(a, b, w).map(p => `${p.x},${p.y}`).join(' ');
}

/** SVG polygon points for the strip of the band from a to b lying between offsets o1 and o2 from its centre line. */
export function bandStrip(a: Point, b: Point, o1: number, o2: number): string {
  return stripCorners(a, b, o1, o2).map(p => `${r2(p.x)},${r2(p.y)}`).join(' ');
}

/** SVG path of the arena with the band cut out; draw it with fill-rule="evenodd". The arena is round, or a square of half-width `square`. */
export function outsideBandPath(a: Point, b: Point, w = 40, square?: number): string {
  const R = ARENA_RADIUS, s = square;
  const [first, ...rest] = bandCorners(a, b, w);
  const arena = s === undefined ? `M${-R} 0A${R} ${R} 0 1 0 ${R} 0A${R} ${R} 0 1 0 ${-R} 0Z` : `M${-s} ${-s}H${s}V${s}H${-s}Z`;
  return `${arena}M${first.x} ${first.y}${rest.map(p => `L${p.x} ${p.y}`).join('')}Z`;
}

/**
 * The pieces of a sweeping wall at progress u: it runs ±reach around its centre, with each gap cut out.
 * Gaps are offsets along the wall from its travel path; positive is to the right of the direction of travel.
 */
export function sweepSegments(from: Point, to: Point, u: number, gaps: number[] = [], gapWidth = 16, reach = ARENA_RADIUS): [Point, Point][] {
  const { nx, ny } = axis(from, to);
  const c = lerp(from, to, u);
  const at = (s: number): Point => ({ x: c.x + nx * s, y: c.y + ny * s });
  const holes = [...gaps].sort((p, q) => p - q);
  const out: [Point, Point][] = [];
  let start = -reach;
  for (const s of holes) {
    const lo = Math.min(s - gapWidth / 2, reach);
    if (lo > start) out.push([at(start), at(lo)]);
    start = Math.max(start, s + gapWidth / 2);
  }
  if (start < reach) out.push([at(start), at(reach)]);
  return out;
}

/** A jagged lightning polyline from a to b that jitters up to amp either side, the same every time for a given seed. */
export function boltPoints(a: Point, b: Point, amp: number, seed: number, step = 9): string {
  const { dx, dy, len, nx, ny } = axis(a, b);
  const count = Math.max(1, Math.round(len / step));
  const pts: string[] = [];
  for (let i = 0; i <= count; i++) {
    const jitter = i === 0 || i === count ? 0 : ((i % 2 ? 1 : -1) * (0.4 + 0.6 * Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233))) * amp);
    const u = i / count;
    pts.push(`${r2(a.x + dx * u + nx * jitter)},${r2(a.y + dy * u + ny * jitter)}`);
  }
  return pts.join(' ');
}

/**
 * Lightning bolts for a band: along its middle, or, for an outside band, parallel lines filling the arena either side.
 * On a square arena of half-width `square`, bolts run long and the arena clip stops them at the edge.
 */
export function bandBolts(a: Point, b: Point, w = 40, outside = false, square?: number): string[] {
  const { len, ux, uy, nx, ny } = axis(a, b);
  const R = square === undefined ? ARENA_RADIUS : square * Math.SQRT2;
  const offsets = outside ? [1, 2, 3, 4, 5, 6].flatMap(k => [w / 2 + 18 * k - 6, -(w / 2 + 18 * k - 6)]).filter(o => Math.abs(o) < R - 4) : [0];
  return offsets.map((o, i) => {
    // Run each bolt across the arena chord at this offset, so outside bolts don't spill past the edge.
    const half = square === undefined ? Math.sqrt(Math.max(0, R * R - o * o)) - 2 : R;
    const mid = { x: (a.x + b.x) / 2 + nx * o, y: (a.y + b.y) / 2 + ny * o };
    const reach = outside ? half : Math.min(half, len / 2);
    return boltPoints({ x: mid.x - ux * reach, y: mid.y - uy * reach }, { x: mid.x + ux * reach, y: mid.y + uy * reach }, outside ? 4 : Math.min(5, w / 5), i + 1);
  });
}

/** SVG path of a cone from a aimed at b, angleDeg wide and r long; without r it reaches the arena edge. */
export function conePath(a: Point, b: Point, angleDeg = 60, r?: number): string {
  const edge = lineEnd(a, b, true);
  const len = r ?? Math.hypot(edge.x - a.x, edge.y - a.y);
  const mid = Math.atan2(b.y - a.y, b.x - a.x);
  const half = (Math.min(angleDeg, 359.9) * Math.PI) / 360;
  const at = (t: number) => `${r2(a.x + Math.cos(t) * len)} ${r2(a.y + Math.sin(t) * len)}`;
  return `M${r2(a.x)} ${r2(a.y)}L${at(mid - half)}A${r2(len)} ${r2(len)} 0 ${angleDeg > 180 ? 1 : 0} 1 ${at(mid + half)}Z`;
}

/** The point len away from a along compass bearing deg (0 north, 90 east, clockwise). */
export function bearing(a: Point, deg: number, len: number): Point {
  const t = (deg * Math.PI) / 180;
  return { x: r2(a.x + Math.sin(t) * len) + 0, y: r2(a.y - Math.cos(t) * len) + 0 };
}

/** SVG path of the sector from a between compass bearings fromDeg and toDeg, len long. */
export function sectorPath(a: Point, fromDeg: number, toDeg: number, len: number): string {
  const p = bearing(a, fromDeg, len), q = bearing(a, toDeg, len);
  const large = Math.abs(toDeg - fromDeg) > 180 ? 1 : 0;
  const sweep = toDeg > fromDeg ? 1 : 0;
  return `M${r2(a.x)} ${r2(a.y)}L${p.x} ${p.y}A${len} ${len} 0 ${large} ${sweep} ${q.x} ${q.y}Z`;
}

/** SVG path of a ring around `at` (default the arena centre) between two radii; draw it with fill-rule="evenodd". */
export function donutPath(inner: number, outer = ARENA_RADIUS, at: Point = { x: 0, y: 0 }): string {
  const circle = (r: number) => `M${at.x - r} ${at.y}A${r} ${r} 0 1 0 ${at.x + r} ${at.y}A${r} ${r} 0 1 0 ${at.x - r} ${at.y}Z`;
  return circle(outer) + circle(inner);
}
