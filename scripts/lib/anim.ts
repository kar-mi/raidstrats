/** Shared helpers for the animation generators in scripts/gen-*.ts. Arena coordinates: x east, y south, compass bearings with 0 north and 90 east. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contentDir } from '../../src/paths';
import type { ActorState, AnimActor, MechanicAnimation, Point } from '../../src/types';

/** Rounds to one decimal, turning -0 into 0. */
export const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
/** A point rounded to one decimal. */
export const pt = (x: number, y: number): Point => ({ x: r1(x), y: r1(y) });
/** The point `len` from `from` along compass bearing `deg`. */
export const offset = (from: Point, deg: number, len: number): Point => {
  const t = (deg * Math.PI) / 180;
  return pt(from.x + Math.sin(t) * len, from.y - Math.cos(t) * len);
};
/** A point at compass bearing `deg`, `r` from the arena centre. */
export const polar = (deg: number, r: number): Point => offset({ x: 0, y: 0 }, deg, r);
/** The point `len` from `from` on the way to `to`. */
export const toward = (from: Point, to: Point, len: number): Point => {
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  return pt(from.x + ((to.x - from.x) / d) * len, from.y + ((to.y - from.y) / d) * len);
};
/** Whole-degree compass bearing from one point to another. */
export const bearingTo = (from: Point, to: Point) => Math.round((Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI + 360) % 360;

/** The standard five-player party. */
export const PLAYERS: AnimActor[] = [
  { id: 'tank', kind: 'player', label: 'T', role: 'tank' },
  { id: 'healer', kind: 'player', label: 'H', role: 'healer' },
  { id: 'melee', kind: 'player', label: 'M', role: 'dps' },
  { id: 'range1', kind: 'player', label: 'R1', role: 'dps' },
  { id: 'range2', kind: 'player', label: 'R2', role: 'dps' },
];
export const PLAYER_IDS = PLAYERS.map(p => p.id);

export type Spot = Point | [number, number];
/** Party positions in the order tank, healer, melee, range1, range2. */
export const place = (spots: Spot[]): Record<string, ActorState> =>
  Object.fromEntries(PLAYER_IDS.map((id, i) => {
    const s = spots[i];
    return [id, Array.isArray(s) ? pt(...s) : s];
  }));

/** A small boss token with the generic id `boss`. */
export const boss = (label: string): AnimActor => ({ id: 'boss', kind: 'boss', label, small: true });

/** The JSON file for animation `id` in a raid folder such as `aion-2/ludra`. */
export function animationFile(raid: string, id: string): string {
  const dir = resolve(contentDir, 'raids', raid, 'animations');
  mkdirSync(dir, { recursive: true });
  return resolve(dir, `${id}.json`);
}

/** Writes each animation to its raid's `animations/<id>.json`. */
export function saveAnimations(raid: string, ...animations: MechanicAnimation[]): void {
  for (const a of animations) writeFileSync(animationFile(raid, a.id), `${JSON.stringify(a, null, 2)}\n`);
}
