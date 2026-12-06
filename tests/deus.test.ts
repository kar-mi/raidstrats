import { describe, expect, test } from 'bun:test';
import { loadCatalog } from '../src/content/ContentLoader';
import { FrameResolver, type Choices } from '../src/lib/animation/FrameResolver';
import type { BandEffect, Point, PuddleEffect } from '../src/types';

const catalog = await loadCatalog();
const raid = catalog.raids.find(r => r.id === 'deus-research-base')!;
const animation = (id: string) => raid.encounters.flatMap(e => e.strategies).flatMap(s => s.phases).flatMap(p => p.animations ?? []).find(a => a.id === id)!;
const frames = (id: string, choices: Choices = {}) => { const r = new FrameResolver(animation(id)); return r.frames(choices).map(f => ({ ...f, title: r.title(f) })); };
const PLAYERS = ['tank', 'healer', 'melee', 'range1', 'range2'];
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const ORIGIN = { x: 0, y: 0 };

describe('Deus Research Base', () => {
  test('Gelcos\'s dash puddles run along the edge', () => {
    const bands = frames('marked-dash').flatMap(f => f.effects).filter((e): e is BandEffect => e.kind === 'band');
    expect(bands.length).toBeGreaterThan(0);
    for (const b of bands) {
      const mid = { x: (b.from.x + b.to.x) / 2, y: (b.from.y + b.to.y) / 2 };
      for (const p of [b.from, b.to, mid]) expect(gap(p, ORIGIN)).toBeGreaterThanOrEqual(55);
    }
  });

  const tethered: [string, string[]][] = [['all', PLAYERS.slice(1)], ['melee', ['melee']]];
  test.each(tethered)('Atiel\'s chained players run north, away from the tank (%s)', (choice, who) => {
    const run = frames('tether-shared-hit', { tethered: choice }).find(f => f.title.endsWith('Run north'))!;
    for (const p of who) {
      expect(gap(run.actors[p], run.actors.tank)).toBeGreaterThan(40);
      expect(run.actors[p].y).toBeLessThan(run.actors.tank.y - 40);
    }
  });

  test.each(tethered)('everyone stands inside Atiel\'s shared hit (%s)', choice => {
    const hit = frames('tether-shared-hit', { tethered: choice }).find(f => f.title.endsWith('Hit'))!;
    const circle = hit.effects.find((e): e is PuddleEffect => e.kind === 'puddle')!;
    for (const p of PLAYERS) expect(gap(hit.actors[p], circle.at as Point)).toBeLessThan(circle.r!);
  });
});
