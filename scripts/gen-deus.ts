/** Generates the animations in content/raids/aion-2/deus-research-base/animations. Run: bun scripts/gen-deus.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contentDir } from '../src/paths';
import type { ActorState, AnimActor, AnimEffect, MechanicAnimation, Point } from '../src/types';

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

/** The usual spread while fighting: tank and melee on the boss, the rest around them. */
const FIGHTING = [pt(0, 22), pt(-26, 22), pt(20, 18), pt(-42, -42), pt(40, 30)];

function markedDash(): MechanicAnimation {
  /** R1 kites along the north-west wall. Each line is aimed where R1 stood, and R1 steps aside as it goes out. */
  const WALL = 86;
  const R1 = { kite: polar(310, WALL), dodge1: polar(285, WALL), dodge2: polar(260, WALL) };
  const PUDDLES = [R1.kite, R1.dodge1];
  const PUDDLE_R = 13;
  /** Where Gelcos stops after each dash, short of the player he dashed at. */
  const dash1 = polar(310, 68), dash2 = polar(285, 68);
  /** Tank and melee follow Gelcos, on his side toward the middle. */
  const follow = (at: Point) => ({ tank: toward(at, ORIGIN, 14), melee: toward(toward(at, ORIGIN, 10), pt(at.x + 30, at.y + 30), 8) });
  const puddles = (n: number): AnimEffect[] => PUDDLES.slice(0, n).map(at => ({ kind: 'puddle', at, r: PUDDLE_R, steady: true }));
  const line = (aim: string): AnimEffect => ({ kind: 'line', from: 'boss', to: aim, extend: true, castMs: 1200, result: 'miss' });

  return {
    id: 'marked-dash',
    title: 'Marked dash: step by step',
    caption: 'Top-down view of the arena. Red strip: Gelcos\'s dash. Red line: the line he fires. Red circles: lightning puddles. Positions are an example.',
    actors: [boss('Gel'), ...PLAYERS, { id: 'aim-1', kind: 'orb', label: 'aim' }, { id: 'aim-2', kind: 'orb', label: 'aim' }],
    stops: [
      {
        id: '1', label: 'Fighting', caption: 'The party is fighting Gelcos.',
        actors: { boss: ORIGIN, ...place(FIGHTING), 'aim-1': { ...R1.kite, hidden: true }, 'aim-2': { ...R1.dodge1, hidden: true } },
      },
      {
        id: '2', label: 'Mark', caption: 'Gelcos marks the farthest player, R1, with an eye.',
        actors: { range1: { marker: 'eye' } },
        effects: [{ kind: 'lane', from: 'boss', to: 'range1', width: 12 }],
      },
      {
        id: '3', label: 'Kite', moveMs: 1400, caption: 'R1 runs straight to the wall, so the puddles will land at the edge.',
        actors: { range1: R1.kite },
        effects: [{ kind: 'lane', from: 'boss', to: 'range1', width: 12 }],
      },
      {
        id: '4', label: 'Dash 1', moveMs: 700, caption: 'Gelcos dashes at R1. The dash knocks down anyone it hits. Tank and melee follow him.',
        actors: { boss: dash1, ...follow(dash1) },
      },
      {
        id: '5', label: 'Line 1', moveMs: 1200, caption: 'He fires a long line at R1, toward the wall. R1 steps aside along the wall.',
        actors: { range1: R1.dodge1 },
        effects: [line('aim-1')],
      },
      {
        id: '6', label: 'Puddle 1', moveMs: 400, caption: 'The line leaves a lightning puddle at the edge.',
        effects: puddles(1),
      },
      {
        id: '7', label: 'Dash 2', moveMs: 700, caption: 'Gelcos dashes at R1 a second time.',
        actors: { boss: dash2, ...follow(dash2) },
        effects: puddles(1),
      },
      {
        id: '8', label: 'Line 2', moveMs: 1200, caption: 'A second line toward the wall. R1 steps aside again.',
        actors: { range1: R1.dodge2 },
        effects: [...puddles(1), line('aim-2')],
      },
      {
        id: '9', label: 'Puddle 2', moveMs: 400, caption: 'A second puddle, also at the edge.',
        effects: puddles(2),
      },
      {
        id: '10', label: 'Jump', moveMs: 600, holdMs: 900, caption: 'Gelcos jumps on R1 with an area hit. Stay out of it unless you are R1.',
        actors: { boss: toward(R1.dodge2, ORIGIN, 6), range1: { marker: null } },
        effects: [...puddles(2), { kind: 'ring', at: R1.dodge2, r: 22 }],
      },
      {
        id: '11', label: 'Done', moveMs: 1400, caption: 'The tank brings Gelcos back to the middle. Both puddles are at the edge, where they are out of the way. At 25% they stretch into lines across the arena.',
        actors: { boss: ORIGIN, ...place(FIGHTING) },
        effects: puddles(2),
      },
    ],
  };
}

/** Atiel faces the tank, with the group spread around. */
const ATIEL = [pt(0, 24), pt(-34, 30), pt(22, 20), pt(-40, -30), pt(42, -24)];

function tether(): MechanicAnimation {
  const TANK = ATIEL[0];
  /** Where everyone gets pulled to, around the tank. */
  const pulled = [TANK, pt(-8, 32), pt(8, 32), pt(-8, 16), pt(8, 16)];
  /** Everyone else runs outward, away from the tank and from each other. */
  const apart = [TANK, polar(235, 70), polar(125, 70), polar(300, 72), polar(60, 72)];
  const chains: AnimEffect[] = ids.slice(1).map(id => ({ kind: 'lane', from: id, to: 'tank', width: 2.5 }));

  return {
    id: 'tether',
    title: 'Tether: step by step',
    caption: 'Top-down view of the arena. Thin red strips: the chains linking each player to the tank. Positions are an example.',
    actors: [boss('Ati'), ...PLAYERS],
    stops: [
      { id: '1', label: 'Fighting', caption: 'The party is fighting Atiel.', actors: { boss: ORIGIN, ...place(ATIEL) } },
      { id: '2', label: 'Pull', moveMs: 700, caption: 'Atiel pulls the group in, close to the tank.', actors: place(pulled) },
      { id: '3', label: 'Chained', caption: 'Every player is chained to the tank. The chains drain health while they hold.', effects: chains },
      { id: '4', label: 'Run apart', moveMs: 1800, caption: 'Run away from the tank and from each other. The chains stretch as you go.', actors: place(apart), effects: chains },
      { id: '5', label: 'Broken', moveMs: 300, caption: 'The chains break once everyone is far enough apart.' },
      { id: '6', label: 'Back', moveMs: 1400, caption: 'Back to your spots.', actors: place(ATIEL) },
    ],
  };
}

function sharedHit(): MechanicAnimation {
  const TARGET = ATIEL[1];
  const R = 16;
  /** Four arrows pointing inward at the marked player. */
  const arrows: AnimEffect[] = [0, 90, 180, 270].map(deg => {
    const out = polar(deg, R + 12), inn = polar(deg, R + 2);
    return { kind: 'arrow', from: pt(TARGET.x + out.x, TARGET.y + out.y), to: pt(TARGET.x + inn.x, TARGET.y + inn.y) };
  });
  const mark: AnimEffect[] = [{ kind: 'puddle', at: TARGET, r: R, tone: 'bait', steady: true }, ...arrows];
  const offsets = [[0, -8], [0, 0], [8, -3], [-8, -3], [5, 6]];
  const stacked = place(ids.map((_, i) => pt(TARGET.x + offsets[i][0], TARGET.y + offsets[i][1])));

  return {
    id: 'shared-hit',
    title: 'Shared hit: step by step',
    caption: 'Top-down view of the arena. Yellow circle and arrows: the shared hit on H. Red: the hit. Positions and the marked player are examples.',
    actors: [boss('Ati'), ...PLAYERS],
    stops: [
      { id: '1', label: 'Fighting', caption: 'The party is fighting Atiel.', actors: { boss: ORIGIN, ...place(ATIEL) } },
      { id: '2', label: 'Mark', caption: 'Atiel marks H with a circle and four arrows pointing inward.', effects: mark },
      { id: '3', label: 'Stack', moveMs: 1600, caption: 'Everyone runs into the circle. H stays put.', actors: stacked, effects: mark },
      {
        id: '4', label: 'Hit', moveMs: 400, holdMs: 900, caption: 'The hit lands and is split between everyone in the circle. At least three players keep it small. Alone, it can kill.',
        effects: [{ kind: 'puddle', at: TARGET, r: R, steady: true }],
      },
      { id: '5', label: 'Back', moveMs: 1400, caption: 'Back to your spots.', actors: place(ATIEL) },
    ],
  };
}

save(markedDash());
save(tether());
save(sharedHit());
console.log('wrote the Deus Research Base animations');
