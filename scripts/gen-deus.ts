/** Generates the animations in content/raids/aion-2/deus-research-base/animations. Run: bun scripts/gen-deus.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contentDir } from '../src/paths';
import type { ActorState, AnimActor, AnimCase, AnimEffect, MechanicAnimation, Point } from '../src/types';

const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
const pt = (x: number, y: number): Point => ({ x: r1(x), y: r1(y) });
const polar = (deg: number, r: number) => pt(Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r);
/** The point `length` from `from` on the way to `to`. */
const toward = (from: Point, to: Point, length: number) => {
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  return pt(from.x + ((to.x - from.x) / d) * length, from.y + ((to.y - from.y) / d) * length);
};
const ORIGIN = pt(0, 0);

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
  const dir = resolve(contentDir, 'raids/aion-2/deus-research-base/animations');
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, `${a.id}.json`), `${JSON.stringify(a, null, 2)}\n`);
}

function markedDash(): MechanicAnimation {
  /** The tank holds Gelcos near the north wall. The marked player runs to the wall beside him and moves along it, so every dash runs along the edge. */
  const B0 = polar(0, 58);
  const WALL = 86;
  /** R1's spots along the wall, in order. */
  const K = [318, 295, 272, 250, 228].map(deg => polar(deg, WALL));
  /** Where Gelcos stops after each dash, just short of R1. */
  const dash1 = polar(322, 72), dash2 = polar(276, 72);
  /** Each dash leaves a lightning puddle along its whole path. */
  const PATHS = [[B0, dash1], [dash1, dash2]];
  const puddles = (n: number): AnimEffect[] => PATHS.slice(0, n).map(([from, to]) => ({ kind: 'band', from, to, width: 12, tone: 'purple', steady: true }));
  /** Tank and melee follow Gelcos on the side toward the middle, away from the puddles. */
  const follow = (deg: number, r: number) => ({ tank: polar(deg, r - 16), melee: polar(deg - 12, r - 6) });
  const line = (aim: string): AnimEffect => ({ kind: 'line', from: 'boss', to: aim, extend: true, castMs: 1200, result: 'miss' });
  const START = [polar(0, 42), pt(8, -10), polar(14, 50), pt(-10, 25), pt(30, 0)];

  return {
    id: 'marked-dash',
    title: 'Marked dash: step by step',
    caption: 'Top-down view of the arena. Red strip: Gelcos\'s dash. Red line: the line he fires. Purple strips: the lightning puddles the dashes leave. Positions are an example.',
    actors: [boss('Gel'), ...PLAYERS, { id: 'aim-1', kind: 'orb', label: 'aim' }, { id: 'aim-2', kind: 'orb', label: 'aim' }],
    stops: [
      {
        id: '1', label: 'Fighting', caption: 'The tank holds Gelcos near the wall.',
        actors: { boss: B0, ...place(START), 'aim-1': { ...K[1], hidden: true }, 'aim-2': { ...K[3], hidden: true } },
      },
      {
        id: '2', label: 'Mark', caption: 'Gelcos marks the farthest player, R1, with an eye.',
        actors: { range1: { marker: 'eye' } },
        effects: [{ kind: 'lane', from: 'boss', to: 'range1', width: 12 }],
      },
      {
        id: '3', label: 'Kite', moveMs: 1400, caption: 'R1 runs to the wall beside Gelcos, so his dash runs along the edge.',
        actors: { range1: K[0] },
        effects: [{ kind: 'lane', from: 'boss', to: 'range1', width: 12 }],
      },
      {
        id: '4', label: 'Dash 1', moveMs: 700, caption: 'Gelcos dashes at R1, and R1 moves on along the wall. The dash knocks down anyone it hits and leaves a lightning puddle along its whole path. Tank and melee follow him.',
        actors: { boss: dash1, ...follow(322, 72), range1: K[1] },
        effects: puddles(1),
      },
      {
        id: '5', label: 'Line 1', moveMs: 1200, caption: 'He fires a long line at R1. R1 steps aside along the wall.',
        actors: { range1: K[2] },
        effects: [...puddles(1), line('aim-1')],
      },
      {
        id: '6', label: 'Dash 2', moveMs: 700, caption: 'Gelcos dashes at R1 a second time. The second puddle also runs along the edge.',
        actors: { boss: dash2, ...follow(276, 72), range1: K[3] },
        effects: puddles(2),
      },
      {
        id: '7', label: 'Line 2', moveMs: 1200, caption: 'A second line. R1 steps aside again.',
        actors: { range1: K[4] },
        effects: [...puddles(2), line('aim-2')],
      },
      {
        id: '8', label: 'Jump', moveMs: 600, holdMs: 900, caption: 'Gelcos jumps on R1 with an area hit. Stay out of it unless you are R1.',
        actors: { boss: toward(K[4], ORIGIN, 6), range1: { marker: null } },
        effects: [...puddles(2), { kind: 'ring', at: K[4], r: 20 }],
      },
      {
        id: '9', label: 'Done', moveMs: 1400, caption: 'The tank brings Gelcos back. Both puddles line the edge, out of the way. At 25% they stretch into lines across the arena.',
        actors: { boss: B0, ...place(START) },
        effects: puddles(2),
      },
    ],
  };
}

/** Atiel faces the tank, with the group spread around. */
const ATIEL = [pt(0, 24), pt(-34, 30), pt(22, 20), pt(-40, -30), pt(42, -24)];

function tetherSharedHit(): MechanicAnimation {
  const TANK = ATIEL[0];
  /** Who gets chained to the tank: everyone on T3 and above, only the melee below. */
  const TETHERED: Record<string, string[]> = { all: ids.slice(1), melee: ['melee'] };
  const pulled: Record<string, Point> = { healer: pt(-8, 32), melee: pt(8, 32), range1: pt(-8, 16), range2: pt(8, 16) };
  /** The tethered players run north, past either side of Atiel. The tank stays. */
  const north: Record<string, Point> = { healer: polar(320, 72), melee: polar(40, 72), range1: polar(340, 74), range2: polar(20, 74) };
  const chains = (who: string[]): AnimEffect[] => who.map(id => ({ kind: 'lane', from: id, to: 'tank', width: 2.5 }));
  const perCase = (build: (who: string[], key: string) => Omit<AnimCase, 'when'>): AnimCase[] =>
    Object.entries(TETHERED).map(([key, who]) => ({ when: { tethered: key }, ...build(who, key) }));

  /** The shared hit lands on H, wherever H ended up. */
  const R = 16;
  const target = (key: string) => (key === 'all' ? north.healer : ATIEL[1]);
  const mark = (at: Point): AnimEffect[] => [
    { kind: 'puddle', at, r: R, tone: 'bait', steady: true },
    ...[0, 90, 180, 270].map((deg): AnimEffect => {
      const out = polar(deg, R + 12), inn = polar(deg, R + 2);
      return { kind: 'arrow', from: pt(at.x + out.x, at.y + out.y), to: pt(at.x + inn.x, at.y + inn.y) };
    }),
  ];
  const offsets = [[0, 8], [0, 0], [8, 3], [-8, 3], [5, -6]];
  const stacked = (at: Point) => place(ids.map((_, i) => pt(at.x + offsets[i][0], at.y + offsets[i][1])));

  return {
    id: 'tether-shared-hit',
    title: 'Tether and shared hit: step by step',
    caption: 'Top-down view of the arena. Thin red strips: the chains to the tank. Yellow circle and arrows: the shared hit on H. Red: the hit. Positions and the marked player are examples. Pick who gets chained.',
    options: [{ id: 'tethered', label: 'Chained', choices: [{ id: 'all', label: 'All players (T3+)' }, { id: 'melee', label: 'Tank and melee (T1–T2)' }] }],
    actors: [boss('Ati'), ...PLAYERS],
    stops: [
      { id: '1', label: 'Fighting', caption: 'The party is fighting Atiel.', actors: { boss: ORIGIN, ...place(ATIEL) } },
      {
        id: '2', label: 'Pull', moveMs: 700, caption: 'Atiel pulls players in, close to the tank.',
        cases: perCase(who => ({ actors: Object.fromEntries(who.map(id => [id, pulled[id]])) })),
      },
      {
        id: '3', label: 'Chained', caption: 'The chains drain health while they hold.',
        cases: perCase((who, key) => ({ caption: key === 'all' ? 'On T3 and above, every player is chained to the tank.' : 'Below T3, only the melee is chained to the tank.', effects: chains(who) })),
      },
      {
        id: '4', label: 'Run north', moveMs: 1800, caption: 'Everyone chained runs north, away from the tank. The tank stays put, and the chains stretch.',
        cases: perCase(who => ({ actors: Object.fromEntries(who.map(id => [id, north[id]])), effects: chains(who) })),
      },
      { id: '5', label: 'Broken', moveMs: 300, caption: 'The chains break.' },
      {
        id: '6', label: 'Shared hit', caption: 'Right after the tether, Atiel marks H with a circle and four arrows pointing inward.',
        cases: perCase((_, key) => ({ effects: mark(target(key)) })),
      },
      {
        id: '7', label: 'Stack', moveMs: 1600, caption: 'Everyone runs into the circle, the tank included. H stays put.',
        cases: perCase((_, key) => ({ actors: stacked(target(key)), effects: mark(target(key)) })),
      },
      {
        id: '8', label: 'Hit', moveMs: 400, holdMs: 900, caption: 'The hit lands and is split between everyone in the circle. At least three players keep it small. Alone, it can kill.',
        cases: perCase((_, key) => ({ effects: [{ kind: 'puddle', at: target(key), r: R, steady: true }] })),
      },
      { id: '9', label: 'Back', moveMs: 1400, caption: 'Back to your spots.', actors: place(ATIEL) },
    ],
  };
}

save(markedDash());
save(tetherSharedHit());
console.log('wrote the Deus Research Base animations');
