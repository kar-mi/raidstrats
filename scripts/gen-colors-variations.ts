/** Generates content/raids/aion-2/ludra/animations/colors-variations.json. Run: bun scripts/gen-colors-variations.ts */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contentDir } from '../src/paths';
import type { ActorState, AnimCase, AnimEffect, AnimStop, MechanicAnimation, Point } from '../src/types';

const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
const pt = (x: number, y: number): Point => ({ x: r1(x), y: r1(y) });
const mirror = (p: Point): Point => pt(-p.x, p.y);

const red = ['p1', 'p2', 'p3', 'p4', 'p5'];
const blue = ['p6', 'p7', 'p8', 'p9', 'p10'];
const roles = ['dps', 'healer', 'dps', 'healer', 'tank', 'healer', 'dps', 'dps', 'healer', 'tank'] as const;

// Square phase 2 arena: the 6x6 grid (half-width 84) inside a wall two cells further out (half-width 140). Ludra stands against the wall.
const LUDRA = { n: pt(0, -126), e: pt(126, 0), w: pt(-126, 0), s: pt(0, 126) };
// A group of five around a centre.
const CLUSTER = [pt(0, 0), pt(-10, -8), pt(10, -8), pt(-10, 8), pt(10, 8)];
const group = (ids: string[], c: Point): Record<string, ActorState> =>
  Object.fromEntries(ids.map((id, i) => [id, pt(c.x + CLUSTER[i].x, c.y + CLUSTER[i].y)]));
// Each color's tank and one DPS are melee, close to the boss; the other three stay at range.
const MELEE = ['p1', 'p5', 'p7', 'p10'];
const PAIR = [pt(0, -8), pt(6, 7)];
const party = (ids: string[], ranged: Point, melee: Point): Record<string, ActorState> => ({
  ...group(ids.filter(id => !MELEE.includes(id)), ranged),
  ...Object.fromEntries(ids.filter(id => MELEE.includes(id)).map((id, i) => [id, pt(melee.x + PAIR[i].x, melee.y + PAIR[i].y)])),
});
const spots = (ids: string[], ps: Point[]): Record<string, ActorState> => Object.fromEntries(ids.map((id, i) => [id, ps[i]]));

/** An arrow from a to b, trimmed at both ends so it clears the tokens. */
function arrow(a: Point, b: Point, trim = 14): AnimEffect {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
  return { kind: 'arrow', from: pt(a.x + ux * trim, a.y + uy * trim), to: pt(b.x - ux * trim, b.y - uy * trim) };
}

const RED_HOME = pt(45, -55);
const BLUE_HOME = mirror(RED_HOME);
const RED_MELEE = pt(28, -100);
const BLUE_MELEE = mirror(RED_MELEE);
const home = { ...party(red, RED_HOME, RED_MELEE), ...party(blue, BLUE_HOME, BLUE_MELEE) };

// Laser left to right (west to east, seen facing Ludra in the north): it turns about a point at the north wall, starting parallel
// to the wall so no strip behind it stays safe, sweeps through south and stops at 125,
// short of the east wall. Everyone below where it stops is safe: red deep in the north-east corner, blue tucked in beside Ludra.
const LASER_START = 270;
/** Where the laser turns: just behind Ludra, right against the north wall. */
const LASER_FROM = pt(0, -139);
const LASER_END = 125;
const RED_CORNER = [pt(126, -126), pt(126, -112), pt(126, -98), pt(113, -119), pt(113, -105)];
const BLUE_NEAR = [pt(32, -130), pt(44, -130), pt(56, -130), pt(50, -119), pt(62, -119)];

const c = (variant: string, caption: string, actors?: Record<string, ActorState>, effects?: AnimEffect[]): AnimCase =>
  ({ when: { variant }, caption, ...(actors && { actors }), ...(effects && { effects }) });

/** A jump east (dir 1) or west (dir -1): blue stays left and red right facing Ludra, so the near color slides south and the far color crosses the north. */
function jump(dir: 1 | -1) {
  const v = dir === 1 ? 'jump-e' : 'jump-w';
  const boss = dir === 1 ? LUDRA.e : LUDRA.w;
  const [near, far] = dir === 1 ? [red, blue] : [blue, red];
  const [nearName, farName] = dir === 1 ? ['Red', 'Blue'] : ['Blue', 'Red'];
  const side = dir === 1 ? 'east' : 'west';
  const nearHand = dir === 1 ? 'right' : 'left';
  const nearFrom = dir === 1 ? RED_HOME : BLUE_HOME;
  const farFrom = dir === 1 ? BLUE_HOME : RED_HOME;
  const nearTo = pt(55 * dir, 45);
  const farVia = pt(0, -45);
  const farTo = pt(55 * dir, -45);
  return [
    c(v, `Ludra jumps ${side}. Blue still goes left and red right, facing Ludra.`, { ludra: boss }, [arrow(LUDRA.n, boss, 18)]),
    c(v, `${nearName} slides to the south-${side}, on your ${nearHand} facing Ludra. ${farName} follows across the north.`,
      { ...party(near, nearTo, pt(100 * dir, 28)), ...party(far, farVia, pt(35 * dir, -80)) }, [arrow(nearFrom, nearTo), arrow(farFrom, farVia)]),
    c(v, `${farName} settles in the north-${side}. Facing Ludra, blue is on your left and red on your right.`, party(far, farTo, pt(100 * dir, -28)), [arrow(farVia, farTo)]),
  ];
}

/** Laser breath left to right (dir 1) or right to left (dir -1). The color on the side where it ends goes to that corner. */
function laser(dir: 1 | -1) {
  const v = dir === 1 ? 'laser-lr' : 'laser-rl';
  const [corner, near] = dir === 1 ? [red, blue] : [blue, red];
  const [cornerName, nearName] = dir === 1 ? ['Red', 'Blue'] : ['Blue', 'Red'];
  const flip = (ps: Point[]) => (dir === 1 ? ps : ps.map(mirror));
  const cornerSpots = flip(RED_CORNER), nearSpots = flip(BLUE_NEAR);
  const centre = (ps: Point[]) => pt(ps.reduce((s, p) => s + p.x, 0) / ps.length, ps.reduce((s, p) => s + p.y, 0) / ps.length);
  const [from, to] = dir === 1 ? [RED_HOME, BLUE_HOME] : [BLUE_HOME, RED_HOME];
  const [startDeg, endDeg] = dir === 1 ? [LASER_START, LASER_END] : [360 - LASER_START, 360 - LASER_END];
  const [start, end] = dir === 1 ? ['west', 'east'] : ['east', 'west'];
  return [
    c(v, `Ludra breathes a laser that will sweep ${start} to ${end}. ${cornerName} goes deep into the north-${end} corner. ${nearName} crosses to the ${end} side too, but stays close to Ludra, apart from ${cornerName.toLowerCase()}.`,
      { ...spots(corner, cornerSpots), ...spots(near, nearSpots) }, [arrow(from, centre(cornerSpots)), arrow(to, centre(nearSpots))]),
    c(v, `The laser sweeps all of the ${start} side and stops short of the ${end} wall, so both colors are safe.`, undefined,
      [{ kind: 'beam', from: LASER_FROM, fromDeg: startDeg, toDeg: endDeg }]),
    c(v, 'Go back to your usual sides.', home),
  ];
}

const jumpE = jump(1), jumpW = jump(-1), laserLR = laser(1), laserRL = laser(-1);

const jumpS = [
  c('jump-s', 'Ludra jumps south.', { ludra: LUDRA.s }, [arrow(LUDRA.n, LUDRA.s, 18)]),
  c('jump-s', 'Each color walks straight down its own side: red stays east, blue stays west.',
    { ...party(red, pt(45, 55), pt(28, 100)), ...party(blue, pt(-45, 55), pt(-28, 100)) }, [arrow(RED_HOME, pt(45, 55)), arrow(BLUE_HOME, pt(-45, 55))]),
  c('jump-s', 'Facing Ludra, red is now on your left and blue on your right. That is fine.'),
];

const def = [
  c('default', 'Here player 8 drifts toward red: they tether and both take damage.', { p8: pt(14, -55) },
    [{ kind: 'line', from: 'p8', to: 'p4', castMs: 2000, result: 'hit' }]),
  c('default', 'Step back to your own side.', { p8: home.p8 }),
  c('default', 'Hold this split until Ludra jumps or breathes.'),
];

const stops: AnimStop[] = [
  {
    id: '1', label: 'Colors',
    caption: 'Every player gets a red or blue color. Facing Ludra, red goes right and blue goes left.',
    actors: { ludra: LUDRA.n, ...Object.fromEntries(Object.entries(home).map(([id, p]) => [id, { ...p, color: red.includes(id) ? 'red' : 'blue' }])) },
  },
  { id: '2', label: 'Cue', caption: 'Never stand near the other color.', cases: [def[0], jumpE[0], jumpW[0], jumpS[0], laserLR[0], laserRL[0]] },
  { id: '3', label: 'Resolve', caption: 'Keep your color together.', cases: [def[1], jumpE[1], jumpW[1], jumpS[1], laserLR[1], laserRL[1]] },
  { id: '4', label: 'Settle', caption: 'Colors never cross.', cases: [def[2], jumpE[2], jumpW[2], jumpS[2], laserLR[2], laserRL[2]] },
];

const animation: MechanicAnimation = {
  id: 'colors-variations',
  title: 'Colors: variations',
  grid: 6,
  caption: 'The square phase 2 arena. Red and blue rings: player colors. Purple line: laser breath. Pick a variant to see where each color goes.',
  options: [{
    id: 'variant', label: 'Variant', choices: [
      { id: 'default', label: 'Default' },
      { id: 'jump-e', label: 'Jump east' },
      { id: 'jump-w', label: 'Jump west' },
      { id: 'jump-s', label: 'Jump south' },
      { id: 'laser-lr', label: 'Laser left to right' },
      { id: 'laser-rl', label: 'Laser right to left' },
    ],
  }],
  actors: [
    { id: 'ludra', kind: 'boss', label: 'Ludra' },
    ...[...red, ...blue].map((id, i) => ({ id, kind: 'player' as const, label: String(i + 1), role: roles[i] })),
  ],
  stops,
};

const out = resolve(contentDir, 'raids/aion-2/ludra/animations/colors-variations.json');
writeFileSync(out, JSON.stringify(animation, null, 2) + '\n');
console.log(`wrote ${out}`);
