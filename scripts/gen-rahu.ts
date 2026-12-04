/** Generates the rahu-*.json files in content/raids/aion-2/ludra/animations. Run: bun scripts/gen-rahu.ts */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contentDir } from '../src/paths';
import type { ActorState, AnimActor, AnimEffect, AnimStop, MechanicAnimation, Point } from '../src/types';

const pt = (x: number, y: number): Point => ({ x, y });
const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
/** The point `len` away from `from` along compass bearing `deg` (0 north, 90 east). */
const toward = (from: Point, deg: number, len: number): Point => {
  const t = (deg * Math.PI) / 180;
  return pt(r1(from.x + Math.sin(t) * len), r1(from.y - Math.cos(t) * len));
};
/** A point at compass bearing `deg`, `r` from the arena centre. */
const polar = (deg: number, r: number): Point => toward(pt(0, 0), deg, r);

const RAHU: AnimActor = { id: 'rahu', kind: 'boss', label: 'Rahu' };
const PLAYERS: AnimActor[] = [
  { id: 'tank', kind: 'player', label: 'T', role: 'tank' },
  { id: 'healer', kind: 'player', label: 'H', role: 'healer' },
  { id: 'melee', kind: 'player', label: 'M', role: 'dps' },
  { id: 'range1', kind: 'player', label: 'R1', role: 'dps' },
  { id: 'range2', kind: 'player', label: 'R2', role: 'dps' },
];
const ids = PLAYERS.map(p => p.id);
type Spots = [number, number][];
/** Positions in the order tank, healer, melee, range1, range2. */
const place = (spots: Spots): Record<string, ActorState> => Object.fromEntries(ids.map((id, i) => [id, pt(...spots[i])]));
const atSpots = (spots: Spots): Point[] => spots.map(([x, y]) => pt(x, y));

function save(a: MechanicAnimation): void {
  writeFileSync(resolve(contentDir, `raids/aion-2/ludra/animations/${a.id}.json`), `${JSON.stringify(a, null, 2)}\n`);
}

function eye(): MechanicAnimation {
  // Rahu faces south, so the 30 degree safe wedge is north of him.
  const front = pt(0, 60);
  const wedge: Spots = [[0, -26], [-6, -48], [6, -48], [0, -62], [0, -76]];
  const cast = (stage: 'telegraph' | 'follow' | 'strike'): AnimEffect => ({ kind: 'cone', from: 'rahu', to: front, stage, angle: 330, tone: 'red' });
  const out = pt(55, 6), wall = pt(90, 6);
  const line = (to: Point | string, stage: 'follow' | 'strike'): AnimEffect => ({ kind: 'cone', from: 'rahu', to, stage, angle: 8, tone: 'red' });
  return {
    id: 'rahu-eye',
    title: 'Eye mechanic: step by step',
    caption: 'Top-down view of the arena. Red: where Rahu\'s attack will hit. The thin red wedge is the eye line. Use the a and b buttons on step 4 to compare where to bait the line.',
    actors: [RAHU, ...PLAYERS],
    stops: [
      {
        id: '1', label: 'Fighting',
        caption: 'Rahu is fighting the tank as usual.',
        actors: { rahu: { ...pt(0, 40), facing: 180 }, ...place([[0, 64], [-26, 22], [-20, 36], [20, 30], [26, 14]]) },
      },
      {
        id: '2', label: 'Jump',
        caption: 'Rahu jumps to the middle of the arena and deals medium damage to everyone.',
        actors: { rahu: pt(0, 0) },
        effects: [{ kind: 'ring', at: pt(0, 0), r: 100 }],
      },
      {
        id: '3', label: 'Hide behind', moveMs: 1600,
        caption: 'He starts casting an attack that hits everything except a thin 30 degree wedge right behind him. Everyone hides in it.',
        actors: place(wedge),
        effects: [cast('telegraph')],
      },
      {
        id: '4', label: 'Eye marker', moveMs: 1600,
        caption: 'R2 gets the eye marker. A lethal red line points from Rahu at them and follows them. R2 walks out to bait it away from the party.',
        actors: { range2: { marker: 'eye' } },
        effects: [cast('follow')],
        variants: [
          { id: 'a', label: 'In the open', caption: 'Pick a spot away from the wedge, so the line points away from the party.', actors: { range2: out }, effects: [line('range2', 'follow')] },
          { id: 'b', label: 'At the wall', caption: 'If baiting is hard, walk all the way to the wall, so the line can\'t swing through the party.', actors: { range2: wall }, effects: [line('range2', 'follow')] },
        ],
      },
      {
        id: '5', label: 'Line locks', moveMs: 1600,
        caption: 'After about 2 seconds the line locks in place and stops following. R2 runs back into the wedge.',
        actors: { range2: pt(0, -76) },
        effects: [cast('follow'), line(out, 'follow')],
      },
      {
        id: '6', label: 'Hit', moveMs: 400,
        caption: 'The attack and the line hit. Only the wedge behind Rahu is safe, and the line hits empty ground.',
        effects: [cast('strike'), line(out, 'strike')],
      },
      {
        id: '7', label: 'Back to the fight',
        caption: 'The mechanic is over. The tank picks Rahu back up.',
        actors: { range2: { marker: null }, ...place([[0, 24], [-26, -18], [-20, -32], [20, -26], [26, -12]]) },
      },
    ],
  };
}

function donutRings(): MechanicAnimation {
  // Rahu faces south at the tank. The melee group is with the tank; the ranged group stands well north.
  const spots: Spots = [[0, 24], [0, -50], [-16, 26], [-14, -56], [14, -56]];
  const donuts: AnimEffect[] = atSpots(spots).map(at => ({ kind: 'donut', at, inner: 7, outer: 12 }));
  const rings: AnimEffect[] = atSpots(spots).map(at => ({ kind: 'ring', at, r: 75, durMs: 2400 }));
  return {
    id: 'rahu-donut-rings',
    title: 'Donut rings: step by step',
    caption: 'Top-down view of the arena. Red circles under each player: their donut. Red rings: the jumpable rings that expand from each donut.',
    actors: [RAHU, ...PLAYERS],
    stops: [
      {
        id: '1', label: 'Two groups',
        caption: `Before the rings come, split into two groups: the tank and melee together, and the healer and ranged together, some distance away.`,
        actors: { rahu: { ...pt(0, 0), facing: 180 }, ...place(spots) },
      },
      {
        id: '2', label: 'Rings appear', moveMs: 300,
        caption: 'Every player gets a ring around them with a small donut on the floor.',
        effects: donuts,
      },
      {
        id: '3', label: 'Rings expand', moveMs: 300, holdMs: 1200,
        caption: 'The donuts expire and a ring expands from each one. Your own group\'s rings pass you straight away. Watch the other group\'s rings coming and jump over them as they reach you.',
        effects: rings,
      },
      {
        id: '4', label: 'Back to the fight',
        caption: 'The rings are gone. Rahu can cleave the tank right after, which is why the ranged group stands away from him.',
      },
    ],
  };
}

function wheel(): MechanicAnimation {
  /** Each player's bearing and distance from the middle, in the order tank, healer, melee, range1, range2. */
  const ring = (spec: [number, number][]): Spots => spec.map(([deg, r]) => { const p = polar(deg, r); return [p.x, p.y]; });
  const slices = (fromDeg: number, toDeg: number): AnimEffect[] =>
    [0, 180].map(off => ({ kind: 'slice', from: 'rahu', fromDeg: fromDeg + off, toDeg: toDeg + off }));
  const edge = ring([[60, 85], [110, 85], [240, 85], [290, 85], [150, 85]]);
  const dashed = ring([[30, 85], [110, 85], [210, 85], [290, 85], [150, 85]]);
  const inside = ring([[30, 40], [150, 40], [210, 40], [340, 40], [170, 40]]);
  const stack: Spots = [[4, -26], [24, -14], [12, -33], [15, -20], [24, -28]];
  const stackMark: AnimEffect = { kind: 'puddle', at: 'range1', r: 16, tone: 'safe' };
  return {
    id: 'rahu-wheel',
    title: 'Wheel of Torment: step by step',
    caption: 'Top-down view of the arena. White: the two pizza slices, which turn clockwise 30 degrees at a time. Red: the circle, then donuts, moving out from the middle. Green: the stack.',
    actors: [RAHU, ...PLAYERS],
    stops: [
      {
        id: '1', label: 'Teleport',
        caption: 'Every player is teleported to the edge of the arena.',
        actors: { rahu: pt(0, 0), ...place(edge) },
      },
      {
        id: '2', label: 'Circle', moveMs: 300,
        caption: 'Two thin pizza slices come out of Rahu, opposite each other. At the same time, a circle hits the middle. Stay at the edge.',
        effects: [...slices(0, 0), { kind: 'puddle', at: pt(0, 0), r: 25 }],
      },
      {
        id: '3', label: 'First donut',
        caption: 'The slices turn 30 degrees clockwise. A donut hits just outside where the circle was. Keep waiting at the edge.',
        effects: [...slices(0, 30), { kind: 'donut', inner: 25, outer: 50 }],
      },
      {
        id: '4', label: 'Dash through',
        caption: 'The slices turn again and reach the tank and melee. Dash backwards through the slice with Space, into the space it has already passed. The next donut hits further out.',
        actors: place(dashed),
        effects: [...slices(30, 60), { kind: 'donut', inner: 50, outer: 75 }],
      },
      {
        id: '5', label: 'Run in', moveMs: 1600,
        caption: 'The last donut will hit the edge, so run in now, through the ground that was already hit. Stay out of the slices.',
        actors: place(inside),
        effects: slices(60, 90),
      },
      {
        id: '6', label: 'Last donut',
        caption: 'The last donut hits the edge, behind everyone. R1 gets the stack marker.',
        effects: [...slices(90, 120), { kind: 'donut', inner: 75 }, stackMark],
      },
      {
        id: '7', label: 'Stack', moveMs: 1600,
        caption: 'Everyone stacks on R1 next to Rahu. If a slice is in your way, dash through it. Healers can heal through the circle hits before the stack if needed.',
        actors: place(stack),
        effects: [...slices(120, 150), stackMark],
      },
      {
        id: '8', label: 'Stack hits',
        caption: 'The stack is shared by everyone and Wheel of Torment ends.',
        effects: [stackMark],
      },
    ],
  };
}

function arenaSplit(): MechanicAnimation {
  const W = 20;
  /** The two red strips that split the arena, leaving north, east, south and west safe. */
  const strips: AnimEffect[] = [[45, 225], [135, 315]].map(([a, b]) => ({ kind: 'band', from: polar(a, 94), to: polar(b, 94), width: W, tone: 'red', steady: true }));
  const RAHU_AT = pt(0, 66);
  const bossBand = (deg: number, len = 40, width = 16): AnimEffect => ({ kind: 'band', from: RAHU_AT, to: toward(RAHU_AT, deg, len), width, tone: 'red' });
  const cross = (degs: number[]): AnimEffect[] => degs.map(d => bossBand(d));
  /** All the puddles dropped up to drop `n`; the newest fades in. */
  const PUDDLES: Spots[] = [
    [[-14, 84], [32, 62], [-32, 62], [-4, 28], [12, 36]],
    [[0, 94], [40, 70], [-40, 70], [-14, 38], [22, 46]],
    [[14, 84], [48, 78], [-48, 78], [-26, 50], [26, 56]],
  ];
  const dropped = (n: number): AnimEffect[] => PUDDLES.slice(0, n).flatMap((spots, i) =>
    atSpots(spots).map(at => ({ kind: 'puddle', at, r: 6, ...(i < n - 1 ? { steady: true } : {}) })));
  const facingSouth: Spots = [[0, 90], [22, 56], [-22, 56], [-10, 42], [10, 42]];
  const slash = (to: Point | string): AnimEffect => ({ kind: 'cone', from: 'rahu', to, stage: 'strike', angle: 50, r: 40 });
  const stop = (s: AnimStop): AnimStop => ({ ...s, effects: [...strips, ...(s.effects ?? [])] });
  return {
    id: 'rahu-arena-split',
    title: 'Arena Split: step by step',
    caption: 'Top-down view of the arena. The two red strips split it, leaving north, east, south and west safe. This pull uses the south. Yellow: an attack about to hit. Red: where an attack hits. Rahu follows the tank, so the party stays together in one safe area.',
    actors: [RAHU, ...PLAYERS],
    stops: [
      stop({
        id: '1', label: 'Split',
        caption: 'Rahu splits the arena with two red strips, from north-east to south-west and from south-east to north-west. The party picks the south area. The tank stands near the south wall.',
        actors: { rahu: { ...pt(0, 0), facing: 180 }, ...place(facingSouth) },
      }),
      stop({
        id: '2', label: '1. Jump to tank',
        caption: 'Rahu jumps to the tank and deals AoE damage around them. Everyone else stays clear.',
        actors: { rahu: RAHU_AT },
        effects: [{ kind: 'puddle', at: 'tank', r: 14 }],
      }),
      ...[1, 2, 3].map((n): AnimStop => stop({
        id: `${n + 2}`, label: `2. Puddle ${n}`, moveMs: 700, holdMs: 700,
        caption: n === 1 ? 'Rahu raises his sword: everyone baits 3 puddles. Walk out and drop the first one.'
          : n === 2 ? 'Keep walking and drop the second puddle.'
          : 'Drop the third puddle. The tank dashes as it drops, to avoid Rahu\'s cleave.',
        actors: place(PUDDLES[n - 1]),
        effects: dropped(n),
      })),
      stop({
        id: '6', label: '3. Cardinal cross',
        caption: 'Come back in, to the diagonals around Rahu. He hits a cross in front, behind and to each side of him.',
        actors: place([[-18, 86], [20, 48], [-20, 48], [18, 86], [-30, 82]]),
        effects: cross([0, 90, 180, 270]),
      }),
      stop({
        id: '7', label: '3. Diagonal cross',
        caption: 'Without moving, he hits a second cross on the diagonals. Step onto the straight lines around him.',
        actors: place([[0, 92], [30, 66], [-30, 66], [0, 40], [0, 26]]),
        effects: cross([45, 135, 225, 315]),
      }),
      stop({
        id: '8', label: '4. Rings',
        caption: 'Donut rings. The tank and melee group up, and the healer and ranged group up on the other side of Rahu.',
        actors: place([[0, 90], [0, 34], [-14, 84], [-12, 42], [12, 42]]),
        effects: atSpots([[0, 90], [0, 34], [-14, 84], [-12, 42], [12, 42]]).map(at => ({ kind: 'donut', at, inner: 7, outer: 12 })),
      }),
      stop({
        id: '9', label: '4. Rings expand', moveMs: 300, holdMs: 1200,
        caption: 'The rings expand. Jump over the other group\'s rings as they reach you.',
        effects: atSpots([[0, 90], [0, 34], [-14, 84], [-12, 42], [12, 42]]).map(at => ({ kind: 'ring', at, r: 60, durMs: 2000 })),
      }),
      stop({
        id: '10', label: '5. Triple Slash',
        caption: 'Triple Slash: three slashes on the tank. The tank moves to Rahu\'s north side, so Rahu turns to face north. The party stays out of the front.',
        actors: { rahu: { facing: 0 }, ...place([[0, 42], [32, 60], [-32, 60], [-30, 78], [30, 78]]) },
        effects: [slash('tank')],
      }),
      stop({
        id: '11', label: '5. Line cleave', moveMs: 400,
        caption: 'The last slash is a long line cleave through the tank. Stay out of the line. Rahu\'s back now faces the south wall, which leaves the party more room for the lasers.',
        effects: [bossBand(0, 130, 14)],
      }),
      stop({
        id: '12', label: '6. Lasers', moveMs: 1600,
        caption: 'Two lasers sweep behind Rahu, from his left and right, and end directly behind him. A small AoE hits in front of him at the same time. Stand in front of Rahu, to his sides.',
        actors: place([[18, 46], [-32, 58], [-18, 46], [32, 58], [0, 26]]),
        effects: [
          { kind: 'beam', from: 'rahu', fromDeg: 270, toDeg: 180 },
          { kind: 'beam', from: 'rahu', fromDeg: 90, toDeg: 180 },
          { kind: 'puddle', at: pt(0, 46), r: 10 },
        ],
      }),
      stop({
        id: '13', label: '7. Double Slash',
        caption: 'Double Slash: two slashes on the tank. The party stays out of the front.',
        actors: place([[0, 42], [32, 60], [-32, 60], [-30, 78], [30, 78]]),
        effects: [slash('tank')],
      }),
      stop({
        id: '14', label: '8. Rings',
        caption: 'Donut rings again. The tank and melee group up in front of Rahu, and the healer and ranged group behind him.',
        actors: place([[0, 42], [-20, 84], [-18, 46], [20, 84], [0, 92]]),
        effects: atSpots([[0, 42], [-20, 84], [-18, 46], [20, 84], [0, 92]]).map(at => ({ kind: 'donut', at, inner: 7, outer: 12 })),
      }),
      stop({
        id: '15', label: '8. Rings expand', moveMs: 300, holdMs: 1200,
        caption: 'The rings expand. Jump over the other group\'s rings.',
        effects: atSpots([[0, 42], [-20, 84], [-18, 46], [20, 84], [0, 92]]).map(at => ({ kind: 'ring', at, r: 60, durMs: 2000 })),
      }),
      {
        id: '16', label: 'Split ends',
        caption: 'Arena Split ends and the strips disappear.',
      },
    ],
  };
}

for (const a of [eye(), donutRings(), wheel(), arenaSplit()]) save(a);
