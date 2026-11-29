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

/** SVG polygon points for a band of width w running from a to b. */
export function bandPoints(a: Point, b: Point, w = 40): string {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (w / 2), ny = (dx / len) * (w / 2);
  return [[a.x + nx, a.y + ny], [b.x + nx, b.y + ny], [b.x - nx, b.y - ny], [a.x - nx, a.y - ny]].map(p => p.join(',')).join(' ');
}
