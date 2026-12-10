/** Shared fixtures and geometry for the animation scenario tests. */
import { loadCatalog } from '../src/content/ContentLoader';
import type { MechanicAnimation, Point, Raid } from '../src/types';

/** The full catalog, drafts included. Loaded once per test file. */
export const catalog = await loadCatalog();

export const PLAYERS = ['tank', 'healer', 'melee', 'range1', 'range2'];
/** A player token's radius. */
export const TOKEN = 6.5;
/** A small boss token's radius. */
export const BOSS = 10;

export const raid = (id: string): Raid => catalog.raids.find(r => r.id === id)!;
/** Every animation in a raid, or in one of its encounters, in phase order. */
export function animationsOf(raidId: string, encounterId?: string): MechanicAnimation[] {
  const encounters = raid(raidId).encounters.filter(e => !encounterId || e.id === encounterId);
  return encounters.flatMap(e => e.strategies).flatMap(s => s.phases).flatMap(p => p.animations ?? []);
}
export const animation = (raidId: string, id: string): MechanicAnimation => animationsOf(raidId).find(a => a.id === id)!;

export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** Compass bearing of a direction vector (0 north, 90 east), unrounded. */
export const bearingOf = (v: Point) => (Math.atan2(v.x, -v.y) * 180) / Math.PI;
/** Compass bearing from one point to another. */
export const bearing = (from: Point, to: Point) => bearingOf({ x: to.x - from.x, y: to.y - from.y });
/** The angle between two bearings, 0 to 180. */
export const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180);
