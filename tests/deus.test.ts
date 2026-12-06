import { describe, expect, test } from 'bun:test';
import { loadCatalog } from '../src/content/ContentLoader';
import { FrameResolver } from '../src/lib/animation/FrameResolver';
import type { Point, PuddleEffect } from '../src/types';

const catalog = await loadCatalog();
const raid = catalog.raids.find(r => r.id === 'deus-research-base')!;
const animation = (id: string) => raid.encounters.flatMap(e => e.strategies).flatMap(s => s.phases).flatMap(p => p.animations ?? []).find(a => a.id === id)!;
const frames = (id: string) => { const r = new FrameResolver(animation(id)); return r.frames().map(f => ({ ...f, title: r.title(f) })); };
const PLAYERS = ['tank', 'healer', 'melee', 'range1', 'range2'];
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

describe('Deus Research Base', () => {
  test('Gelcos leaves every lightning puddle at the edge', () => {
    const puddles = frames('marked-dash').flatMap(f => f.effects).filter((e): e is PuddleEffect => e.kind === 'puddle');
    expect(puddles.length).toBeGreaterThan(0);
    for (const p of puddles) expect(gap(p.at as Point, { x: 0, y: 0 })).toBeGreaterThanOrEqual(70);
  });

  test('Atiel\'s tether ends with everyone far from the tank', () => {
    const run = frames('tether').find(f => f.title.endsWith('Run apart'))!;
    for (const p of PLAYERS.slice(1)) expect(gap(run.actors[p], run.actors.tank)).toBeGreaterThan(40);
  });

  test('everyone stands inside Atiel\'s shared hit', () => {
    const hit = frames('shared-hit').find(f => f.title.endsWith('Hit'))!;
    const circle = hit.effects.find((e): e is PuddleEffect => e.kind === 'puddle')!;
    for (const p of PLAYERS) expect(gap(hit.actors[p], circle.at as Point)).toBeLessThan(circle.r!);
  });
});
