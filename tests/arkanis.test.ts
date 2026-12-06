import { describe, expect, test } from 'bun:test';
import { loadCatalog } from '../src/content/ContentLoader';
import { FrameResolver } from '../src/lib/animation/FrameResolver';
import type { Point } from '../src/types';

const catalog = await loadCatalog();
const raid = catalog.raids.find(r => r.id === 'shattered-arkanis')!;
const animation = (id: string) => raid.encounters.flatMap(e => e.strategies).flatMap(s => s.phases).flatMap(p => p.animations ?? []).find(a => a.id === id)!;
const PLAYERS = ['tank', 'healer', 'melee', 'range1', 'range2'];
const dist = (p: Point, a: Point, b: Point) => {
  const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2));
  return Math.hypot(p.x - (a.x + t * (b.x - a.x)), p.y - (a.y + t * (b.y - a.y)));
};

describe('Shattered Arkanis colors', () => {
  const resolver = new FrameResolver(animation('colors'));
  const options = resolver.animation.options![0].choices.map(c => c.id);
  test.each(options)('orbs reach their catcher and cross nobody else (%s)', order => {
    const frames = resolver.frames({ order });
    frames.forEach((frame, i) => {
      if (!resolver.title(frame).endsWith('Collect')) return;
      const before = frames[i - 1];
      const orbs = Object.keys(frame.actors).filter(id => id.startsWith('orb') && frame.actors[id].dead);
      expect(orbs.length).toBe(8);
      for (const id of orbs) {
        const from = before.actors[id], to = frame.actors[id];
        const catcher = PLAYERS.find(p => Math.hypot(frame.actors[p].x - to.x, frame.actors[p].y - to.y) < 1);
        if (to.x === 0 && to.y === 0) expect(catcher).toBeUndefined();
        else {
          expect(catcher).toBeDefined();
          expect(frame.actors[catcher!].color).toBe(to.color);
        }
        for (const p of PLAYERS) {
          if (p === catcher) continue;
          expect(dist(frame.actors[p], from, to)).toBeGreaterThan(7);
        }
      }
      // Everyone moves to catch, and catches only their own color.
      for (const p of PLAYERS) expect(Math.hypot(frame.actors[p].x - before.actors[p].x, frame.actors[p].y - before.actors[p].y)).toBeGreaterThan(5);
    });
  });
});
