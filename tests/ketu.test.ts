import { describe, expect, test } from 'bun:test';
import { loadCatalog } from '../src/content/ContentLoader';
import { CatalogValidator } from '../src/content/CatalogValidator';
import { FrameResolver, type Frame } from '../src/lib/animation/FrameResolver';
import { FrameTimeline } from '../src/lib/animation/Timeline';
import { lerp, ease } from '../src/lib/animation/geometry';
import type { AnimEffect, MechanicAnimation, Point } from '../src/types';

const catalog = await loadCatalog();
const ketu = catalog.raids.find(r => r.id === 'ludra')!.encounters.find(e => e.id === 'ketu')!;
const animations = ketu.strategies[0].phases.flatMap(p => p.animations ?? []);
const get = (id: string) => animations.find(a => a.id === id)!;
const PLAYERS = ['tank', 'healer', 'melee', 'range1', 'range2'];
const TOKEN = 6.5;
const bearing = (p: Point) => (Math.atan2(p.x, -p.y) * 180) / Math.PI;
const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180);
/** How far a point is outside a slice from the middle; negative inside. */
const clearance = (p: Point, deg: number, half = 15) => {
  const over = apart(bearing(p), deg) - half;
  return Math.hypot(p.x, p.y) * Math.sin((Math.min(90, over) * Math.PI) / 180);
};
const main = (a: MechanicAnimation) => new FrameResolver(a).frames().filter(f => f.main);

test('every animation is linked', () => {
  expect(animations.map(a => a.id).sort()).toEqual(['ketu-crystals', 'ketu-falling-orbs', 'ketu-gaze-1', 'ketu-gaze-2', 'ketu-orbs']);
});

describe.each(['party', 'solo'])('crystals: %s', variation => {
  const solo = variation === 'solo';
  const frames = new FrameResolver(get('ketu-crystals')).frames({ variation });
  const crystals = get('ketu-crystals').actors.filter(a => a.kind === 'crystal').map(a => a.id);
  const strike = frames.find(f => f.effects.some(e => e.kind === 'cone' && e.stage === 'strike'))!;
  const cones = strike.effects.flatMap(e => (e.kind === 'cone' ? [e.to as Point] : []));
  const doers = solo ? ['tank'] : PLAYERS;
  test('there are 16 crystals, and party is the default', () => {
    expect(crystals.length).toBe(16);
    expect(new FrameResolver(get('ketu-crystals')).choices()).toEqual({ variation: 'party' });
  });
  test('players are clear of the red, or in solo all in it with only the tank protected', () => {
    for (const id of PLAYERS) {
      const inRed = cones.some(c => clearance(strike.actors[id], bearing(c), 45) < 0);
      if (solo) expect(inRed).toBe(true);
      else for (const c of cones) expect(clearance(strike.actors[id], bearing(c), 45)).toBeGreaterThan(TOKEN);
      expect(!!strike.actors[id].invuln).toBe(solo && id === 'tank');
      expect(strike.actors[id].dead).toBe(solo && id !== 'tank');
    }
  });
  test('everyone is alive at the end', () => {
    for (const id of PLAYERS) expect(frames.at(-1)!.actors[id].dead).toBe(false);
  });
  test('the red breaks exactly the crystals inside it', () => {
    for (const id of crystals) expect(strike.actors[id].dead).toBe(cones.some(c => clearance(strike.actors[id], bearing(c), 45) <= 0));
  });
  test('crystals are cracked, then broken by a player inside the green circle', () => {
    const used: string[] = [];
    for (const key of solo ? ['4', '8', '10'] : ['7', '9']) {
      const i = frames.findIndex(f => f.key === key), f = frames[i];
      const broken = crystals.filter(id => f.actors[id].dead && !frames[i - 1].actors[id].dead);
      expect(broken.length).toBe(doers.length);
      expect(f.effects.flatMap(e => (e.kind === 'burst' ? [e.at as string] : [])).sort()).toEqual([...broken].sort());
      for (const id of broken) expect(frames[i - 1].actors[id].cracked).toBe(true);
      for (const p of doers) {
        expect(f.actors[p].invuln).toBe(true);
        const hit = broken.filter(id => Math.hypot(f.actors[p].x - f.actors[id].x, f.actors[p].y - f.actors[id].y) <= 9);
        expect(hit.length).toBe(1);
        used.push(...hit);
      }
    }
    expect(new Set(used).size).toBe(solo ? 3 : 10);
  });
  test('crystals are near the edge', () => {
    for (const id of crystals) expect(Math.hypot(strike.actors[id].x, strike.actors[id].y)).toBeGreaterThan(70);
  });
});

describe.each(['ketu-gaze-1', 'ketu-gaze-2'])('%s', id => {
  const frames = main(get(id));
  const slices = (f: Frame) => f.effects.flatMap(e => (e.kind === 'slice' ? [e] : []));
  test('players stay out of the white slices while moving', () => {
    frames.forEach((f, i) => {
      for (const s of slices(f)) for (const p of PLAYERS) for (let u = 0; u <= 1; u += 0.05) {
        if (s.fromDeg === s.toDeg && u < 0.99) continue; // It only fades in on arrival.
        const at = lerp(frames[i - 1].actors[p], f.actors[p], ease(u));
        expect(clearance(at, s.fromDeg + (s.toDeg - s.fromDeg) * ease(u))).toBeGreaterThan(TOKEN);
      }
    });
  });
  test('the slices leave a 30 degree gap in the north', () => {
    const ends = slices(frames.filter(f => slices(f).length).at(-1)!).map(s => s.toDeg);
    expect(ends).toEqual([330, 30]);
  });
  test('players stay out of the middle puddle until it turns green', () => {
    frames.forEach((f, i) => {
      const c = f.effects.flatMap(e => (e.kind === 'puddle' ? [e] : []))[0];
      for (const p of PLAYERS) for (let u = 0; u <= 1; u += 0.05) {
        const at = lerp((frames[i - 1] ?? f).actors[p], f.actors[p], u);
        if (!c.tone) expect(Math.hypot(at.x, at.y)).toBeGreaterThan(c.r! + TOKEN);
      }
      if (c.tone === 'safe') for (const p of PLAYERS) expect(Math.hypot(f.actors[p].x, f.actors[p].y)).toBeLessThan(c.r! - TOKEN);
    });
  });
  test('players stand in laser gaps', () => {
    const f = frames.find(x => x.effects.some(e => e.kind === 'sweep'))!;
    const sweep = f.effects.flatMap(e => (e.kind === 'sweep' ? [e] : []))[0];
    for (const p of PLAYERS) expect(Math.min(...sweep.gaps!.map(g => Math.abs(g - f.actors[p].x)))).toBeLessThanOrEqual(sweep.gapWidth! / 2 - TOKEN);
  });
  test('all 15 adds die', () => {
    const last = frames.at(-1)!;
    expect(get(id).actors.filter(a => a.kind === 'add' && last.actors[a.id].dead).length).toBe(15);
  });
});

test('players look at red orbs and away from blue ones', () => {
  for (const color of ['red', 'blue'] as const) {
    const f = new FrameResolver(get('ketu-orbs')).frames({ orb1: color }).find(x => x.key === '5')!;
    const orb = f.effects.find(e => e.kind === 'orb' && e.order === 1) as { at: Point };
    for (const p of PLAYERS) {
      const to = bearing({ x: orb.at.x - f.actors[p].x, y: orb.at.y - f.actors[p].y });
      expect(apart(f.actors[p].facing!, color === 'red' ? to : to + 180)).toBeLessThan(1);
    }
  }
});
test('orb colors default to red, red, blue, and red then blue in Gaze 2', () => {
  expect(new FrameResolver(get('ketu-orbs')).choices()).toEqual({ orb1: 'red', orb2: 'red', orb3: 'blue' });
  expect(new FrameResolver(get('ketu-gaze-2')).choices()).toEqual({ orb1: 'red', orb2: 'blue' });
});
test('falling orbs are collected in every combination', () => {
  for (const orb1 of ['cardinal', 'intercardinal']) for (const orb2 of ['cardinal', 'intercardinal']) for (const first of ['ranged', 'tank']) {
    const f = new FrameResolver(get('ketu-falling-orbs')).frames({ orb1, orb2, first })[2];
    const orbs = f.effects.flatMap(e => (e.kind === 'orb' ? [e.at as Point] : []));
    expect(orbs.length).toBe(2);
    expect(f.actors[first === 'tank' ? 'tank' : 'range1']).toMatchObject(orbs[0]);
    expect(f.actors.range2).toMatchObject(orbs[1]);
  }
});
test('everyone reaches the donut safe spot', () => {
  const f = main(get('ketu-orbs')).at(-1)!;
  for (const p of PLAYERS) expect(Math.hypot(f.actors[p].x - f.actors.ketu.x, f.actors[p].y - f.actors.ketu.y)).toBeLessThan(32 - TOKEN);
});

describe('timeline', () => {
  const frame = (effects: AnimEffect[]): Frame => ({ key: '1', stopIndex: 0, label: 'Stop', main: true, actors: {}, effects, caption: '', moveMs: 1000, holdMs: 0, cast: { label: 'C', fromS: 8, toS: 4, totalS: 8, under: 'ketu' } });
  test('the cast bar counts down while actors move', () => {
    const tl = new FrameTimeline(frame([]), false);
    expect([0, 500, 1000, 5000].map(t => tl.at(t).castLeft)).toEqual([8, 6, 4, 4]);
  });
  test('slices turn with the actors; still ones fade in on arrival', () => {
    const tl = new FrameTimeline(frame([]), false);
    expect(tl.at(500).slice(180, 240)).toEqual({ deg: 210, alpha: 1 });
    expect(tl.at(500).slice(180, 180)).toEqual({ deg: 180, alpha: 0 });
  });
  test('a burst starts on arrival, grows and fades, then stays faint', () => {
    const tl = new FrameTimeline(frame([{ kind: 'burst', at: 'c1' }]), false);
    expect(tl.at(999).burst.alpha).toBe(0);
    expect(tl.at(1000).burst).toEqual({ progress: 0, alpha: 1 });
    expect(tl.at(tl.end).burst).toEqual({ progress: 1, alpha: 0.25 });
  });
  test('deaths wait for arrival', () => {
    const tl = new FrameTimeline(frame([]), false);
    expect([tl.at(999).arrived, tl.at(1000).arrived]).toEqual([false, true]);
  });
});

test.each([
  ['a cast outside its total', (a: MechanicAnimation) => { a.stops[0].cast!.fromS = 11; }],
  ['a cast under an unknown actor', (a: MechanicAnimation) => { a.stops[0].cast!.under = 'nobody'; }],
  ['a facing that is not a number', (a: MechanicAnimation) => { a.stops[0].actors!.tank.facing = 'north' as unknown as number; }],
  ['a slice from an unknown actor', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'slice', from: 'nobody', fromDeg: 0, toDeg: 1 }]; }],
  ['a shot at an unknown actor', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'shot', from: 'tank', to: 'nobody' }]; }],
  ['a burst on an unknown actor', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'burst', at: 'nobody' }]; }],
  ['a bad cone tone', (a: MechanicAnimation) => { (a.stops[0].effects![0] as { tone: string }).tone = 'green'; }],
])('rejects %s', (_name, mutate) => {
  const c = structuredClone(catalog);
  mutate(c.raids.find(r => r.id === 'ludra')!.encounters.find(e => e.id === 'ketu')!.strategies[0].phases.flatMap(p => p.animations ?? []).find(a => a.id === 'ketu-crystals')!);
  expect(() => new CatalogValidator().validate(c)).toThrow();
});
