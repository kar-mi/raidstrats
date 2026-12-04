import { describe, expect, test } from 'bun:test';
import { loadCatalog } from '../src/content/ContentLoader';
import { FrameResolver, type Frame } from '../src/lib/animation/FrameResolver';
import type { BandEffect, ConeEffect, MechanicAnimation, Point } from '../src/types';
import { lineEnd } from '../src/lib/animation/geometry';

const catalog = await loadCatalog();
const rahu = catalog.raids[0].encounters.find(e => e.id === 'rahu')!;
const animations = rahu.strategies[0].phases.flatMap(p => p.animations ?? []);
const get = (id: string) => animations.find(a => a.id === id)!;
const PLAYERS = ['tank', 'healer', 'melee', 'range1', 'range2'];
const TOKEN = 6.5;
const BOSS = 10;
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
/** True if a point is clear of a cone's area by more than a token. */
const clearOfCone = (f: Frame, c: ConeEffect, p: Point) => {
  const from = typeof c.from === 'string' ? f.actors[c.from] : c.from, to = typeof c.to === 'string' ? f.actors[c.to] : c.to;
  return wedgeClearance(from, p, bearing(from, to), (c.angle ?? 60) / 2) > TOKEN || (c.r !== undefined && dist(from, p) > c.r + TOKEN);
};
/** Every player is within `gap` of someone else, so groups are tight. */
const tight = (f: Frame, gap: number) => PLAYERS.every(p => PLAYERS.some(q => q !== p && dist(f.actors[p], f.actors[q]) <= gap));
/** The point `len` from `from` along compass bearing `deg`. */
const toward = (from: Point, deg: number, len: number): Point => ({ x: from.x + Math.sin((deg * Math.PI) / 180) * len, y: from.y - Math.cos((deg * Math.PI) / 180) * len });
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
  test('the attack shows in yellow from the bait step, then hits with everyone inside the 30 degree wedge behind Rahu', () => {
    const attack = (f: Frame) => of(f, 'cone').find(c => c.angle === 330);
    expect(frames.map(f => attack(f)?.stage ?? null)).toEqual([null, null, 'telegraph', 'follow', 'strike', null]);
    expect(frames.every(f => !attack(f)?.tone)).toBe(true);
    const back = strike.actors.rahu.facing! + 180;
    for (const p of PLAYERS) expect(wedgeClearance(strike.actors.rahu, strike.actors[p], back, 15)).toBeLessThan(-TOKEN);
  });
  test('there is one bait, and R2 runs back when the timer above them reaches 2', () => {
    expect(frames.every(f => f.main)).toBe(true);
    const back = frames.find(f => f.cast?.fromS === 2)!;
    expect(back.cast).toMatchObject({ under: 'range2', above: true, toS: 0 });
    expect(wedgeClearance(back.actors.rahu, back.actors.range2, 0, 15)).toBeLessThan(-TOKEN);
    // R2 baits on the same step the party hides, before the line locks.
    const bait = frames.find(f => f.cast?.fromS === 5)!;
    expect(bait.actors.range2.marker).toBe('eye');
    for (const p of PLAYERS.filter(p => p !== 'range2')) expect(wedgeClearance(bait.actors.rahu, bait.actors[p], 0, 15)).toBeLessThan(-TOKEN);
  });
  test('the jump only hits around Rahu', () => {
    const f = frames.find(x => of(x, 'puddle').some(c => c.at === 'rahu'))!;
    expect(of(f, 'puddle')[0].r!).toBeLessThan(40);
  });
  test('the eye line points away from the party', () => {
    const lines = frames.flatMap(f => of(f, 'cone').filter(c => c.tone === 'red').map(c => [f, c] as const));
    expect(lines.length).toBe(3);
    for (const [f, c] of lines) {
      expect(c.angle).toBeGreaterThanOrEqual(20);
      for (const p of PLAYERS.filter(p => p !== 'range2')) expect(clearOfCone(f, c, f.actors[p])).toBe(true);
    }
  });
});

describe('wheel of torment', () => {
  const frames = main(get('rahu-wheel'));
  const slices = (f: Frame) => of(f, 'cone').filter(c => c.angle === 30);
  test('the slices hit in phases, 30 degrees further clockwise each time', () => {
    const degs = frames.filter(f => slices(f).length).map(f => Math.round(bearing(f.actors.rahu, slices(f)[0].to as Point)));
    expect(degs).toEqual([0, 30, 60, 90, 120, 150, 180, -150]);
  });
  test('players are outside the slices when they hit, and spread out until they stack', () => {
    for (const f of frames) for (const c of slices(f)) for (const p of PLAYERS) expect(clearOfCone(f, c, f.actors[p])).toBe(true);
    for (const f of frames.slice(0, 2)) for (const p of PLAYERS) for (const q of PLAYERS) if (p < q) expect(dist(f.actors[p], f.actors[q])).toBeGreaterThan(2 * TOKEN);
  });
  test('the circle and donuts go out twice', () => {
    const hits = frames.flatMap(f => [...of(f, 'puddle').filter(c => !c.tone).map(() => 0), ...of(f, 'donut').map(d => d.inner)]);
    expect(hits).toEqual([0, 40, 62, 82, 0, 40, 62, 82]);
  });
  test('players are outside the circle and donuts when they hit', () => {
    for (const f of frames) for (const p of PLAYERS) {
      const r = Math.hypot(f.actors[p].x, f.actors[p].y);
      for (const c of of(f, 'puddle').filter(c => !c.tone)) expect(r).toBeGreaterThan(c.r! + TOKEN);
      for (const d of of(f, 'donut')) expect(r < d.inner - TOKEN || r > (d.outer ?? 100) + TOKEN).toBe(true);
    }
  });
  test('R1 keeps the stack marker from the first hit, and the stack stays together after it runs in', () => {
    const marked = frames.map(f => of(f, 'puddle').some(c => c.tone === 'bait' && c.at === 'range1'));
    expect(marked.slice(1, -1).every(Boolean)).toBe(true);
    for (const f of frames.slice(2, -1)) for (const p of PLAYERS) expect(dist(f.actors[p], f.actors.range1)).toBeLessThanOrEqual(13);
  });
  test('everyone ends up in the stack next to Rahu, and it resolves at the end', () => {
    const f = frames.at(-1)!;
    expect(of(f, 'burst').map(b => b.at)).toEqual(['range1']);
    const stack = of(frames.at(-2)!, 'puddle').find(c => c.tone === 'bait')!;
    for (const p of PLAYERS) {
      expect(dist(f.actors[p], f.actors.range1)).toBeLessThanOrEqual(stack.r!);
      expect(dist(f.actors[p], f.actors.rahu)).toBeLessThan(40);
    }
  });
});

describe('arena split', () => {
  const frames = all(get('rahu-arena-split'));
  const strips = (f: Frame) => of(f, 'band').filter(b => b.steady);
  test('the strips are purple and the crosses yellow', () => {
    for (const f of frames) for (const b of of(f, 'band')) expect(b.tone).toBe(b.steady ? 'purple' : b.width === 16 ? undefined : 'red');
  });
  test('the puddles stay for the whole split, and nobody stands on them', () => {
    const after = frames.filter(f => Number(f.key) >= 6 && Number(f.key) <= 15);
    for (const f of after) {
      const puddles = of(f, 'puddle').filter(c => c.steady && c.r === 4);
      expect(puddles.length).toBe(15);
      for (const c of puddles) for (const p of PLAYERS) expect(dist(f.actors[p], c.at as Point)).toBeGreaterThan(c.r! + TOKEN);
    }
  });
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
      for (const c of of(f, 'cone')) for (const p of c.to === 'tank' ? others : PLAYERS) expect(clearOfCone(f, c, f.actors[p])).toBe(true);
    }
  });
  test('during the lasers everyone is in front of Rahu, and his back faces the nearby wall', () => {
    const f = frames.find(x => of(x, 'beam').length)!;
    const facing = f.actors.rahu.facing!;
    for (const p of PLAYERS) expect(wedgeClearance(f.actors.rahu, f.actors[p], facing, 90)).toBeLessThan(-TOKEN);
    const back = lineEnd(f.actors.rahu, { x: f.actors.rahu.x + Math.sin(((facing + 180) * Math.PI) / 180), y: f.actors.rahu.y - Math.cos(((facing + 180) * Math.PI) / 180) }, true);
    expect(dist(f.actors.rahu, back)).toBeLessThan(35);
  });
  test('the party starts north and Rahu stays in the top right', () => {
    expect(frames.every(f => PLAYERS.every(p => f.actors[p].y < 0))).toBe(true);
    for (const f of frames.slice(1)) expect(f.actors.rahu.x > 0 && f.actors.rahu.y < -50).toBe(true);
  });
  test('the tank keeps Rahu facing into the open, back to the wall, except while dropping puddles and for the line cleave', () => {
    for (const f of frames.slice(1)) {
      const facing = f.actors.rahu.facing!;
      if (['3', '4', '5'].includes(f.key)) continue;
      if (of(f, 'band').some(b => b.width === 14)) {
        // The line cleave points into a strip, not across the party.
        const line = of(f, 'band').find(b => b.width === 14)!;
        expect(strips(f).some(s => bandClearance(s, lineEnd(f.actors.rahu, line.to, false)) < 0 || bandClearance(s, toward(f.actors.rahu, facing, 30)) < 0)).toBe(true);
        continue;
      }
      expect(facing).toBe(225);
    }
  });
  test('the party drops its puddles in the top left', () => {
    for (const f of frames.filter(x => ['3', '4', '5'].includes(x.key))) for (const p of PLAYERS.filter(p => p !== 'tank')) expect(f.actors[p].x < 0 && f.actors[p].y < -40).toBe(true);
  });
  test('groups stack tightly for the rings', () => {
    for (const f of frames.filter(x => of(x, 'donut').length)) expect(tight(f, 10)).toBe(true);
  });
  test('the tank AoE hits only the tank', () => {
    const f = frames.find(x => of(x, 'puddle').some(c => c.at === 'tank'))!;
    for (const p of PLAYERS.filter(p => p !== 'tank')) expect(dist(f.actors[p], f.actors.tank)).toBeGreaterThan(14 + TOKEN);
  });
});

test('donut rings are purple, groups are tight, and rings reach the other group', () => {
  const f = main(get('rahu-donut-rings')).find(x => of(x, 'ring').length)!;
  expect(tight(f, 10)).toBe(true);
  expect(of(f, 'ring').every(r => r.tone === 'purple')).toBe(true);
  const r = of(f, 'ring')[0].r;
  expect(dist(f.actors.tank, f.actors.healer)).toBeLessThan(r);
});

test('Feeding Time kills all four predators on the main path', () => {
  const last = main(get('feeding-time-flow')).at(-1)!;
  for (const a of get('feeding-time-flow').actors.filter(a => a.kind === 'add')) expect(last.actors[a.id].dead).toBe(true);
});
