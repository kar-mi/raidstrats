/** Generates the animations in content/raids/aion-2/shattered-arkanis/animations. Run: bun scripts/gen-arkanis.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contentDir } from '../src/paths';
import type { ActorState, AnimActor, AnimCase, AnimEffect, AnimStop, MechanicAnimation, PlayerColor, Point } from '../src/types';

const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
const pt = (x: number, y: number): Point => ({ x: r1(x), y: r1(y) });
const polar = (deg: number, r: number) => pt(Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r);
/** The point `length` from `from` on the way to `to`. */
const toward = (from: Point, to: Point, length: number) => {
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  return pt(from.x + ((to.x - from.x) / d) * length, from.y + ((to.y - from.y) / d) * length);
};

const boss = (label: string): AnimActor => ({ id: 'boss', kind: 'boss', label, small: true });
const PLAYERS: AnimActor[] = [
  { id: 'tank', kind: 'player', label: 'T', role: 'tank' },
  { id: 'healer', kind: 'player', label: 'H', role: 'healer' },
  { id: 'melee', kind: 'player', label: 'M', role: 'dps' },
  { id: 'range1', kind: 'player', label: 'R1', role: 'dps' },
  { id: 'range2', kind: 'player', label: 'R2', role: 'dps' },
];
const ids = PLAYERS.map(p => p.id);
/** Positions in the order tank, healer, melee, range1, range2. */
const place = (spots: Point[]): Record<string, ActorState> => Object.fromEntries(ids.map((id, i) => [id, spots[i]]));

function save(a: MechanicAnimation): void {
  const dir = resolve(contentDir, 'raids/aion-2/shattered-arkanis/animations');
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, `${a.id}.json`), `${JSON.stringify(a, null, 2)}\n`);
}

function blades(): MechanicAnimation {
  const A = pt(-65, -45), B = pt(65, -45);
  const start = { range1: pt(-35, 35), range2: pt(38, 32) };
  const line = { a: pt(-9, -45), b: pt(9, -45) };
  const cross = { a: pt(43.3, 30), b: pt(-43.3, 30) };
  /** Each blade's red line runs from the blade to its player, and follows both as they move. */
  const lanes: AnimEffect[] = [{ kind: 'lane', from: 'blade-a', to: 'range1', width: 14 }, { kind: 'lane', from: 'blade-b', to: 'range2', width: 14 }];
  const cases = (inLine: Omit<AnimCase, 'when'>, inCross: Omit<AnimCase, 'when'>): AnimCase[] =>
    [{ when: { shape: 'line' }, ...inLine }, { when: { shape: 'cross' }, ...inCross }];

  const stops: AnimStop[] = [
    {
      id: '1', label: 'Fighting', caption: 'The party is fighting Siliator.',
      actors: { boss: pt(0, 0), ...place([pt(0, 22), pt(-24, 14), pt(18, 18), start.range1, start.range2]), 'blade-a': { ...A, hidden: true }, 'blade-b': { ...B, hidden: true } },
    },
    {
      id: '2', label: 'Marks', caption: 'R1 and R2 get the eye. A circular blade appears for each of them and aims a red line at them.',
      actors: { range1: { marker: 'eye' }, range2: { marker: 'eye' }, 'blade-a': { hidden: false }, 'blade-b': { hidden: false } },
      effects: lanes,
    },
    {
      id: '3', label: 'Align', caption: 'The marked players line the blades up to collide. The red lines follow them as they move.', moveMs: 2000,
      effects: lanes,
      cases: cases(
        { caption: 'Line: both stand between the two blades, side by side, so the red lines point straight at each other.', actors: { range1: line.a, range2: line.b } },
        { caption: 'Cross: each stands diagonally across from their blade, so the lines form an X. Both blades are the same distance from the crossing.', actors: { range1: cross.a, range2: cross.b } },
      ),
    },
    {
      id: '4', label: 'Launch', caption: 'The blades start moving toward their players.', moveMs: 1600, holdMs: 600,
      effects: lanes,
      cases: cases(
        { actors: { 'blade-a': pt(-30, -45), 'blade-b': pt(30, -45) } },
        { actors: { 'blade-a': toward(A, cross.a, 42), 'blade-b': toward(B, cross.b, 42) } },
      ),
    },
    {
      id: '5', label: 'Closing', caption: 'The blades close in on each other.', moveMs: 700, holdMs: 800,
      effects: lanes,
      cases: cases(
        { caption: 'Dash away from your own blade, through the other one. Your blade follows you, so the two blades end up crossing paths.', actors: { range1: pt(40, -45), range2: pt(-40, -45), 'blade-a': pt(-13, -45), 'blade-b': pt(13, -45) } },
        { caption: 'Keep the lines crossing so both blades reach the middle of the X together.', actors: { 'blade-a': toward(A, cross.a, 68), 'blade-b': toward(B, cross.b, 68) } },
      ),
    },
    {
      id: '6', label: 'Break', caption: 'The blades touch and break. The mechanic is resolved.', moveMs: 500,
      actors: { range1: { marker: null }, range2: { marker: null } },
      cases: cases(
        { actors: { 'blade-a': { ...pt(-8, -45), dead: true }, 'blade-b': { ...pt(8, -45), dead: true } },},
        { actors: { 'blade-a': { ...toward(A, cross.a, 77), dead: true }, 'blade-b': { ...toward(B, cross.b, 77), dead: true } },},
      ),
    },
  ];

  return {
    id: 'blades',
    title: 'Blades: step by step',
    caption: 'Top-down view of the arena. Saws: the blades aimed at R1 and R2. Red strips: where each blade will travel, following the player it is aimed at. Blade spawn points are an example. Pick a line or a cross.',
    options: [{ id: 'shape', label: 'Shape', choices: [{ id: 'line', label: 'Line' }, { id: 'cross', label: 'Cross' }] }],
    actors: [boss('Sil'), ...PLAYERS, { id: 'blade-a', kind: 'blade', label: 'A' }, { id: 'blade-b', kind: 'blade', label: 'B' }],
    stops,
  };
}

type Shade = Extract<PlayerColor, 'white' | 'dark'>;

function colors(): MechanicAnimation {
  /** Each round, eight orbs come in: four on the cardinals and four on the intercardinals. The two sets are opposite colors, and swap every round. */
  const CARDS = [0, 90, 180, 270], INTERS = [45, 135, 225, 315];
  const cardColors: Shade[] = ['dark', 'white', 'dark'];
  const orbDegs = [...CARDS, ...INTERS];
  const orbColor = (round: number, deg: number): Shade => (CARDS.includes(deg) ? cardColors[round] : cardColors[round] === 'dark' ? 'white' : 'dark');
  const orbId = (deg: number) => `orb${orbDegs.indexOf(deg) + 1}`;
  const edge = (round: number): Record<string, ActorState> => Object.fromEntries(orbDegs.map(deg => [orbId(deg), { ...polar(deg, 96), hidden: false, dead: false, color: orbColor(round, deg) }]));

  /** Which color each player collects (tank, healer, melee, range1, range2). */
  const buff: Shade[] = ['white', 'white', 'dark', 'white', 'dark'];
  /** Talisra's spear: lowered beside him, and raised. */
  const LOW = pt(0, -18), HIGH = pt(0, -34);
  const START = [pt(0, 30), pt(-30, 25), pt(30, 25), pt(30, -30), pt(-30, -30)];
  /**
   * Each orb travels toward Talisra along its own line. A player stands on a line to intercept its orb, and the orbs nobody catches reach Talisra.
   * Orbs vanish once they arrive.
   */
  const collect = (round: number) => {
    const spots: Record<string, ActorState> = {};
    const orbs: Record<string, ActorState> = {};
    for (const color of ['white', 'dark'] as Shade[]) {
      const players = ids.filter((_, i) => buff[i] === color);
      const degs = orbDegs.filter(d => orbColor(round, d) === color).sort((p, q) => p - q);
      degs.forEach((d, i) => {
        const at = i < players.length ? polar(d, 46) : pt(0, 0);
        if (i < players.length) spots[players[i]] = at;
        orbs[orbId(d)] = { ...at, dead: true };
      });
    }
    return { spots, orbs };
  };
  const rings = Object.fromEntries(ids.map((p, i) => [p, { color: buff[i] }]));

  /** Where each player drops their spot: the two melee beside the boss, the healer far away, and R1 and R2 overlapping. */
  const DROP = [pt(-22, 8), pt(0, -84), pt(22, 8), pt(58, 48), pt(72, 54)];
  const SPOT = 16;
  /** Each player carries a yellow circle that follows them to where they stand. */
  const yellow: AnimEffect[] = ids.map(id => ({ kind: 'puddle', at: id, r: SPOT, tone: 'bait', steady: true }));
  /** R1 and R2 overlap with opposite colors, so both of their spots disappear. */
  const KEPT = [0, 1, 2];
  const spot = (i: number): AnimEffect => ({ kind: 'puddle', at: DROP[i], r: SPOT, tone: buff[i], steady: true });
  const spots = (): AnimEffect[] => KEPT.map(spot);
  /** The hit covers the arena; only the spots of the shown color stay safe. */
  const hit = (color: Shade): AnimEffect[] => [
    ...KEPT.filter(i => buff[i] !== color).map(spot),
    { kind: 'puddle', at: pt(0, 0), r: 100, steady: true },
    ...KEPT.filter(i => buff[i] === color).map(spot),
  ];
  /** Everyone crowds into one of the spots of the color, spread between them. */
  const inside = (color: Shade): Record<string, ActorState> => {
    const open = KEPT.filter(i => buff[i] === color).map(i => DROP[i]);
    const offsets = [[0, 0], [-7, 7], [7, 7], [-7, -7], [7, -7]];
    const count = new Map<number, number>();
    return place(ids.map((_, i) => {
      const which = i % open.length, n = count.get(which) ?? 0;
      count.set(which, n + 1);
      return pt(open[which].x + offsets[n][0], open[which].y + offsets[n][1]);
    }));
  };

  const orders: Shade[][] = [['white', 'dark'], ['dark', 'white'], ['white', 'white', 'dark'], ['dark', 'dark', 'white'], ['dark', 'white', 'white']];
  const key = (order: Shade[]) => `colors-${order.length - 1}-${order.join('-')}`;
  const label = (order: Shade[]) => `Colors ${order.length - 1}: ${order.join(' → ')}`;
  const spear = (shown: Shade[]): AnimEffect[] => shown.map((color, i) => ({ kind: 'orb', at: pt(-60 + i * 18, -34), color, order: i + 1 }));
  const perOrder = (build: (order: Shade[]) => Omit<AnimCase, 'when'>): AnimCase[] => orders.map(order => ({ when: { order: key(order) }, ...build(order) }));
  const ORDINAL = ['First', 'Second', 'Third'];
  const gone = Object.fromEntries(orbDegs.map(d => [orbId(d), { hidden: true }]));

  const names = (round: number) => `${cardColors[round]} on the cardinals and ${cardColors[round] === 'dark' ? 'white' : 'dark'} on the intercardinals`;
  const stops: AnimStop[] = [];
  for (let round = 0; round < 3; round++) {
    const { spots: at, orbs } = collect(round);
    stops.push({
      id: String(stops.length + 1), label: `Round ${round + 1}`, moveMs: round ? 0 : 1200,
      caption: round
        ? `Round ${round + 1}: eight new orbs, now ${names(round)}. The colors swap every round.`
        : `Talisra jumps to the middle. Round 1: eight very small orbs come in from the outside, ${names(round)}.`,
      actors: { ...(round ? {} : { boss: pt(0, 0), ...place(START), spear: { ...LOW, hidden: true } }), ...edge(round) },
    });
    stops.push({
      id: String(stops.length + 1), label: 'Collect', moveMs: 1800,
      caption: round ? 'Collect most of them again.' : 'Each player intercepts orbs of one color only. In this example T, H and R1 take white, and M and R2 take dark. The orbs keep moving toward Talisra, so stand in their way. Nobody catches every orb, so the rest reach Talisra. Taking another color stuns you and removes your buff.',
      // The first catch also gives each player their color.
      actors: { ...Object.fromEntries(ids.map(p => [p, { ...at[p], ...(round ? {} : rings[p]) }])), ...orbs },
    });
  }
  stops.push(
    {
      id: String(stops.length + 1), label: 'Drop', moveMs: 1800,
      caption: 'After the third round, every player gets a yellow circle that follows them. Move to where you want your spot. The two melee (T and M) drop theirs next to the boss, H drops hers far away, and R1 and R2 drop theirs on top of each other.',
      actors: { ...place(DROP), ...gone },
      effects: yellow,
    },
    {
      id: String(stops.length + 1), label: 'Safe spots', moveMs: 400,
      caption: 'The circles are dropped and turn into safe spots in the color each player collected: white for T and H, dark for M. R1 and R2 overlapped with opposite colors, so both of their spots disappear.',
      effects: spots(),
    },
  );
  const ORD = ['first', 'second', 'third'];
  /** Talisra's spear stays lowered, and rises glowing once for each color of the order. The colors shown so far stay numbered at the left. */
  [0, 1, 2].forEach(n => {
    stops.push({
      id: '', label: `Raise ${n + 1}`, moveMs: 900, holdMs: 1400,
      caption: n ? 'Talisra raises his spear again.' : 'The buffs are gone. Talisra raises his spear.',
      actors: { spear: { ...HIGH, hidden: false }, ...(n ? {} : Object.fromEntries(ids.map(p => [p, { color: null }]))) },
      effects: spots(),
      cases: perOrder(order => n >= order.length
        ? { caption: 'Colors 1 only shows two colors, so that was the whole order.', actors: { spear: { ...LOW, color: null } }, effects: spear(order) }
        : { caption: `It glows ${order[n]}: the ${ORD[n]} color of ${order.length}.`, actors: { spear: { color: order[n] } }, effects: spear(order.slice(0, n)) }),
    }, {
      id: '', label: `Lower ${n + 1}`, moveMs: 700, holdMs: 900,
      caption: 'The spear is lowered.',
      actors: { spear: { ...LOW, color: null } },
      effects: spots(),
      cases: perOrder(order => ({ caption: n < order.length ? (n === order.length - 1 ? 'Memorize the order.' : `Remember ${order[n]}.`) : 'Nothing more to show.', effects: spear(order.slice(0, n + 1)) })),
    });
  });
  [0, 1, 2].forEach(n => stops.push({
    id: String(stops.length + 1), label: `Hit ${n + 1}`, moveMs: 1100, caption: `${ORDINAL[n]} hit.`,
    cases: perOrder(order => n >= order.length
      ? { caption: 'Colors 1 only has two hits, so the mechanic is already over.', effects: spots() }
      : {
        caption: n && order[n] === order[n - 1] ? `${order[n] === 'white' ? 'White' : 'Dark'} again, so stay in a ${order[n]} spot.` : `Move into a ${order[n]} spot.`,
        actors: inside(order[n]),
        effects: hit(order[n]),
      }),
  }));

  stops.forEach((stop, i) => { stop.id = String(i + 1); });

  return {
    id: 'colors',
    title: 'Colors: step by step',
    caption: 'Top-down view with Talisra in the middle. Small dots: orbs. Yellow circles: spots being dropped. White and dark circles: safe spots. The glowing spear and numbered orbs: the order shown by the spear, one color at a time. Red: the hit. Positions and who takes which color are examples. Pick Colors 1 (two hits) or Colors 2 (three hits) and a spear order.',
    options: [{ id: 'order', label: 'Variant', choices: orders.map(o => ({ id: key(o), label: label(o) })) }],
    actors: [boss('Tal'), { id: 'spear', kind: 'spear', label: 'Spear' }, ...orbDegs.map((d): AnimActor => ({ id: orbId(d), kind: 'orb', label: 'orb' })), ...PLAYERS],
    stops,
  };
}

function crystal(): MechanicAnimation {
  const TRAPPED = pt(0, -50);
  const others = ids.slice(0, 4);
  const start = [pt(0, 22), pt(-45, 20), pt(24, 34), pt(48, -8)];
  const aim = [pt(0, 35), pt(-60, 5), pt(45, 40), pt(65, -25)];
  /** Each player's line runs out toward a hidden target that first points somewhere random, then moves onto the crystal. */
  const stray = [70, 160, 300, 200].map(deg => polar(deg, 150));
  const target = (i: number) => `aim-${i + 1}`;
  const lanes: AnimEffect[] = others.map((id, i) => ({ kind: 'lane', from: id, to: target(i), width: 10, extend: true }));

  return {
    id: 'crystal',
    title: 'Crystal: step by step',
    caption: 'Top-down view of the arena. The green diamond: the crystal trapping R2. Red strips: the line AoE coming out of each other player. Positions are an example.',
    actors: [boss('Tal'), ...PLAYERS, { id: 'prison', kind: 'crystal', label: 'Crystal', large: true }, ...others.map((_, i): AnimActor => ({ id: target(i), kind: 'orb', label: 'aim' }))],
    stops: [
      {
        id: '1', label: 'Fighting', caption: 'The party is fighting Talisra.',
        actors: { boss: pt(0, 0), ...place([...start, TRAPPED]), prison: { ...TRAPPED, hidden: true }, ...Object.fromEntries(others.map((_, i) => [target(i), { ...stray[i], hidden: true }])) },
      },
      {
        id: '2', label: 'Trapped', caption: 'Talisra traps R2 in a crystal. Every other player gets a line AoE shooting out of them.',
        actors: { prison: { hidden: false } },
        effects: lanes,
      },
      {
        id: '3', label: 'Aim', moveMs: 1800, caption: 'Turn and move so your line points at the trapped player. The lines follow you.',
        actors: { ...place([...aim, TRAPPED]), ...Object.fromEntries(others.map((_, i) => [target(i), TRAPPED])) },
        effects: lanes,
      },
      {
        id: '4', label: 'Free', moveMs: 300, caption: 'The lines hit the crystal and free R2.',
        effects: [...lanes, ...others.map((id): AnimEffect => ({ kind: 'line', from: id, to: 'range2', extend: true, castMs: 3000, result: 'hit' }))],
      },
      {
        id: '5', label: 'Freed', moveMs: 500, caption: 'The crystal breaks. R2 is free and the fight continues.',
        actors: { prison: { hidden: true } },
      },
    ],
  };
}

save(blades());
save(colors());
save(crystal());
console.log('wrote the Shattered Arkanis animations');
