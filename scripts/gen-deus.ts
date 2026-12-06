/** Generates the animations in content/raids/aion-2/deus-research-base/animations. Run: bun scripts/gen-deus.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contentDir } from '../src/paths';
import type { ActorState, AnimActor, AnimCase, AnimEffect, MechanicAnimation, Point } from '../src/types';

const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
const pt = (x: number, y: number): Point => ({ x: r1(x), y: r1(y) });
const polar = (deg: number, r: number) => pt(Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r);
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

save(tetherSharedHit());
console.log('wrote the Deus Research Base animations');
