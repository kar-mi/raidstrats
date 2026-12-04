import { describe, expect, test } from 'bun:test';
import { loadCatalog } from '../src/content/ContentLoader';
import { FrameResolver, type Frame } from '../src/lib/animation/FrameResolver';
import type { BandEffect, MechanicAnimation, Point } from '../src/types';

const catalog = await loadCatalog();
const rahu = catalog.raids[0].encounters.find(e => e.id === 'rahu')!;
const animations = rahu.strategies[0].phases.flatMap(p => p.animations ?? []);
const get = (id: string) => animations.find(a => a.id === id)!;
const PLAYERS = ['tank', 'healer', 'melee', 'range1', 'range2'];
const TOKEN = 6.5;
const BOSS = 14;
const bearing = (from: Point, to: Point) => (Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI;
const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180);
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** How far a point is outside a wedge from `from` centred on bearing `deg`, `half` degrees either side; negative inside. */
const wedgeClearance = (from: Point, p: Point, deg: number, half: number) => {
  const over = apart(bearing(from, p), deg) - half;
  return dist(from, p) * Math.sin((Math.max(-90, Math.min(90, over)) * Math.PI) / 180);
};
/** How far a point is outside a band; negative inside. */
const bandClearance = (b: BandEffect, p: Point) => {
  const dx = b.to.x - b.from.x, dy = b.to.y - b.from.y, len = Math.hypot(dx, dy);
  const along = Math.max(0, Math.min(len, ((p.x - b.from.x) * dx + (p.y - b.from.y) * dy) / len));
  return dist(p, { x: b.from.x + (dx * along) / len, y: b.from.y + (dy * along) / len }) - (b.width ?? 40) / 2;
};
const main = (a: MechanicAnimation) => new FrameResolver(a).frames().filter(f => f.main);
const all = (a: MechanicAnimation) => new FrameResolver(a).frames();
const of = <K extends Frame['effects'][number]['kind']>(f: Frame, kind: K) =>
  f.effects.filter((e): e is Extract<Frame['effects'][number], { kind: K }> => e.kind === kind);

test('every animation is linked', () => {
  expect(animations.map(a => a.id).sort()).toEqual(['feeding-time-flow', 'rahu-arena-split', 'rahu-donut-rings', 'rahu-eye', 'rahu-wheel']);
});

test('every animation uses the same five players', () => {
  for (const a of animations) expect(a.actors.filter(x => x.kind === 'player').map(x => x.id)).toEqual(PLAYERS);
});

describe('eye mechanic', () => {
  const frames = all(get('rahu-eye'));
  const strike = frames.find(f => of(f, 'cone').some(c => c.stage === 'strike'))!;
  test('when it hits, everyone is inside the 30 degree wedge behind Rahu', () => {
    const back = strike.actors.rahu.facing! + 180;
    for (const p of PLAYERS) expect(wedgeClearance(strike.actors.rahu, strike.actors[p], back, 15)).toBeLessThan(-TOKEN);
  });
  test('the eye line points away from the party', () => {
    for (const f of frames) for (const c of of(f, 'cone').filter(c => c.angle === 8)) {
      const to = typeof c.to === 'string' ? f.actors[c.to] : c.to;
      for (const p of PLAYERS.filter(p => p !== 'range2')) expect(wedgeClearance(f.actors.rahu, f.actors[p], bearing(f.actors.rahu, to), 4)).toBeGreaterThan(TOKEN);
    }
  });
});

describe('wheel of torment', () => {
  const frames = main(get('rahu-wheel'));
  test('players end every step outside the slices', () => {
    for (const f of frames) for (const s of of(f, 'slice')) for (const p of PLAYERS)
      expect(wedgeClearance(f.actors.rahu, f.actors[p], s.toDeg, 15)).toBeGreaterThan(TOKEN);
  });
  test('players are outside the circle and donuts when they hit', () => {
    for (const f of frames) for (const p of PLAYERS) {
      const r = Math.hypot(f.actors[p].x, f.actors[p].y);
      for (const c of of(f, 'puddle').filter(c => !c.tone)) expect(r).toBeGreaterThan(c.r! + TOKEN);
      for (const d of of(f, 'donut')) expect(r < d.inner - TOKEN || r > (d.outer ?? 100) + TOKEN).toBe(true);
    }
  });
  test('everyone ends up in the stack next to Rahu', () => {
    const f = frames.at(-1)!;
    const stack = of(f, 'puddle').find(c => c.tone === 'safe')!;
    for (const p of PLAYERS) {
      expect(dist(f.actors[p], f.actors.range1)).toBeLessThanOrEqual(stack.r!);
      expect(dist(f.actors[p], f.actors.rahu)).toBeLessThan(40);
    }
  });
});

describe('arena split', () => {
  const frames = all(get('rahu-arena-split'));
  const strips = (f: Frame) => of(f, 'band').filter(b => b.steady);
  test('the strips stay down until the last step', () => {
    expect(frames.slice(0, -1).every(f => strips(f).length === 2)).toBe(true);
    expect(strips(frames.at(-1)!).length).toBe(0);
  });
  test('nobody stands in a strip, and Rahu stays out of them after his jump', () => {
    for (const f of frames.slice(0, -1)) for (const s of strips(f)) {
      for (const p of PLAYERS) expect(bandClearance(s, f.actors[p])).toBeGreaterThan(TOKEN);
      if (f.key !== '1') expect(bandClearance(s, f.actors.rahu)).toBeGreaterThan(BOSS);
    }
  });
  test('only the tank is ever inside a cross, line or slash', () => {
    for (const f of frames) {
      const others = PLAYERS.filter(p => p !== 'tank');
      for (const b of of(f, 'band').filter(b => !b.steady)) for (const p of PLAYERS) {
        if (p === 'tank' && b.width === 14) continue; // The line cleave goes through the tank.
        expect(bandClearance(b, f.actors[p])).toBeGreaterThan(TOKEN);
      }
      for (const c of of(f, 'cone')) for (const p of others) {
        const target = f.actors[c.to as string];
        const outside = wedgeClearance(f.actors.rahu, f.actors[p], bearing(f.actors.rahu, target), c.angle! / 2) > TOKEN || dist(f.actors.rahu, f.actors[p]) > c.r! + TOKEN;
        expect(outside).toBe(true);
      }
    }
  });
  test('during the lasers everyone is in front of Rahu and out of the small AoE', () => {
    const f = frames.find(x => of(x, 'beam').length)!;
    for (const p of PLAYERS) {
      expect(f.actors[p].y).toBeLessThan(f.actors.rahu.y - TOKEN);
      for (const c of of(f, 'puddle')) expect(dist(f.actors[p], c.at as Point)).toBeGreaterThan(c.r! + TOKEN);
    }
  });
  test('the tank AoE hits only the tank', () => {
    const f = frames.find(x => of(x, 'puddle').some(c => c.at === 'tank'))!;
    for (const p of PLAYERS.filter(p => p !== 'tank')) expect(dist(f.actors[p], f.actors.tank)).toBeGreaterThan(14 + TOKEN);
  });
});

test('donut rings reach the other group', () => {
  const f = main(get('rahu-donut-rings')).find(x => of(x, 'ring').length)!;
  const r = of(f, 'ring')[0].r;
  expect(dist(f.actors.tank, f.actors.healer)).toBeLessThan(r);
});

test('Feeding Time kills all four predators on the main path', () => {
  const last = main(get('feeding-time-flow')).at(-1)!;
  for (const a of get('feeding-time-flow').actors.filter(a => a.kind === 'add')) expect(last.actors[a.id].dead).toBe(true);
});
