/** Generates the rahu-*.json files in content/raids/aion-2/ludra/animations. Run: bun scripts/gen-rahu.ts */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contentDir } from '../src/paths';
import type { ActorState, AnimActor, AnimCast, AnimEffect, AnimStop, MechanicAnimation, Point } from '../src/types';

const pt = (x: number, y: number): Point => ({ x, y });
const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
/** The point `len` away from `from` along compass bearing `deg` (0 north, 90 east). */
const toward = (from: Point, deg: number, len: number): Point => {
  const t = (deg * Math.PI) / 180;
  return pt(r1(from.x + Math.sin(t) * len), r1(from.y - Math.cos(t) * len));
};
/** A point at compass bearing `deg`, `r` from the arena centre. */
const polar = (deg: number, r: number): Point => toward(pt(0, 0), deg, r);

const RAHU: AnimActor = { id: 'rahu', kind: 'boss', label: 'Rahu', small: true };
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

/** Positions `d` from `from` at each compass bearing in `degs`. */
const around = (from: Point, degs: number[], d: number): Spots => degs.map(deg => { const p = toward(from, deg, d); return [p.x, p.y]; });
/** Purple donuts under each player, then the purple rings that expand from them. */
const RING_DONUT = { inner: 14, outer: 18 };
const donutsAt = (spots: Spots): AnimEffect[] => atSpots(spots).map(at => ({ kind: 'donut', at, ...RING_DONUT, tone: 'purple' }));
const ringsAt = (spots: Spots, r: number, durMs: number): AnimEffect[] => atSpots(spots).map(at => ({ kind: 'ring', at, r, durMs, tone: 'purple' }));

/** Compass bearing from one point to another (0 north, 90 east). */
const bearingTo = (from: Point, to: Point) => Math.round((Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI + 360) % 360;

/** How wide the eye line is, in degrees. */
const LINE = 20;

function eye(): MechanicAnimation {
  // Rahu faces south, so the 30 degree safe wedge is north of him.
  const front = pt(0, 60);
  const wedge: Spots = [[0, -28], [-5, -48], [5, -48], [0, -62], [0, -76]];
  /** Rahu's attack: yellow while it comes, then it hits everything except the wedge behind him. */
  const attack = (stage: 'telegraph' | 'follow' | 'strike'): AnimEffect => ({ kind: 'cone', from: 'rahu', to: front, stage, angle: 330 });
  // R2 baits just outside the wedge, close to the party, so the line points north-east, clear of everyone.
  const bait = polar(45, 55);
  const line = (to: Point | string, stage: 'follow' | 'strike'): AnimEffect => ({ kind: 'cone', from: 'rahu', to, stage, angle: LINE, tone: 'red' });
  const timer = (fromS: number, toS: number): AnimCast => ({ label: 'Eye', fromS, toS, totalS: 5, under: 'range2', above: true });
  return {
    id: 'rahu-eye',
    title: 'Eye mechanic: step by step',
    caption: 'Top-down view of the arena. Red slice: the eye line. Yellow: Rahu\'s attack coming. The timer above R2 counts down to the hit.',
    actors: [RAHU, ...PLAYERS],
    stops: [
      {
        id: '1', label: 'Fighting',
        caption: 'Rahu is fighting the tank as usual.',
        actors: { rahu: { ...pt(0, 40), facing: 180 }, ...place([[0, 62], [-26, 18], [-22, 32], [22, 30], [28, 14]]) },
      },
      {
        id: '2', label: 'Jump',
        caption: 'Rahu jumps to the middle and hits the area around him.',
        actors: { rahu: pt(0, 0) },
        effects: [{ kind: 'puddle', at: 'rahu', r: 18 }],
      },
      {
        id: '3', label: 'Bait', moveMs: 1600, cast: timer(5, 2),
        caption: 'Rahu starts his attack. Everyone hides in the thin wedge behind him. R2 gets the eye and baits the line just outside the wedge, pointing away from the party.',
        actors: { ...place(wedge), range2: { ...bait, marker: 'eye' } },
        effects: [attack('telegraph'), line('range2', 'follow')],
      },
      {
        id: '4', label: 'Line locks', moveMs: 1600, cast: timer(2, 0),
        caption: 'At 2 seconds the line locks. R2 runs back into the wedge.',
        actors: { range2: pt(0, -76) },
        effects: [attack('follow'), line(bait, 'follow')],
      },
      {
        id: '5', label: 'Hit', moveMs: 400,
        caption: 'Rahu hits everything except the wedge behind him, and the line hits empty ground.',
        effects: [attack('strike'), line(bait, 'strike')],
      },
      {
        id: '6', label: 'Back to the fight',
        caption: 'The tank picks Rahu back up.',
        actors: { range2: { marker: null }, ...place([[0, 22], [-24, -18], [-20, -30], [20, -26], [26, -12]]) },
      },
    ],
  };
}

function donutRings(): MechanicAnimation {
  // Rahu faces south at the tank. The melee group stacks on the tank; the ranged group stacks well north.
  const spots: Spots = [[0, 22], [0, -50], [6, 25], [-6, -54], [6, -54]];
  return {
    id: 'rahu-donut-rings',
    title: 'Donut rings: step by step',
    caption: 'Top-down view of the arena. Purple: each player\'s ring, then the rings expanding from them.',
    actors: [RAHU, ...PLAYERS],
    stops: [
      {
        id: '1', label: 'Two groups',
        caption: 'Stack in two tight groups: tank and melee, and healer and ranged, apart from each other.',
        actors: { rahu: { ...pt(0, 0), facing: 180 }, ...place(spots) },
      },
      {
        id: '2', label: 'Rings appear', moveMs: 300,
        caption: 'Every player gets a ring.',
        effects: donutsAt(spots),
      },
      {
        id: '3', label: 'Rings expand', moveMs: 300, holdMs: 1200,
        caption: 'The rings expand. Jump over the other group\'s rings as they reach you.',
        effects: ringsAt(spots, 75, 2400),
      },
      {
        id: '4', label: 'Back to the fight',
        caption: 'Rahu can cleave the tank after, so the ranged group stays away from him.',
      },
    ],
  };
}

function wheel(): MechanicAnimation {
  /** The circle, then three donuts out to the edge. */
  const BANDS: [number, number][] = [[0, 40], [40, 62], [62, 82], [82, 100]];
  // Where the stack stands for each hit, from the middle: it runs in right behind the first circle, steps out for the second circle, then back in.
  const RADII = [90, 27, 27, 27, 52, 27, 27, 27];
  const START = [70, 120, 250, 300, 150];
  /** Offsets of the other players from R1, who has the stack. */
  const GROUP: Spots = [[-4, -3], [4, -3], [-3, 4], [3, 4]];
  const SPREAD = 5;
  /** Where something `size` wide, `r` out at `deg`, must stand to be clear of a slice pair at `slice`: just behind it if it would hit. */
  const dodge = (deg: number, slice: number, r: number, size: number) => {
    const half = 15 + (Math.asin(size / r) * 180) / Math.PI + 3;
    const off = ((((deg - slice) % 180) + 270) % 180) - 90;
    return Math.abs(off) < half ? (deg - off - half + 360) % 360 : deg;
  };
  const stackMark: AnimEffect = { kind: 'puddle', at: 'range1', r: 13, tone: 'bait', steady: true };
  const stacked = (deg: number, r: number): Record<string, ActorState> => {
    const c = polar(deg, r);
    const spots: Spots = [GROUP[0], GROUP[1], GROUP[2], [0, 0], GROUP[3]];
    return place(spots.map(([x, y]) => [r1(c.x + x), r1(c.y + y)]));
  };
  let group = 120;
  const hits: AnimStop[] = BANDS.concat(BANDS).map(([inner, outer], h) => {
    const slice = h * 30, r = RADII[h];
    if (h > 0) group = dodge(group, slice, r, SPREAD + 6.5);
    const round = h < 4 ? 1 : 2, band = h % 4;
    const area: AnimEffect = band === 0 ? { kind: 'puddle', at: pt(0, 0), r: outer, tone: 'yellow' } : { kind: 'donut', inner, ...(outer < 100 ? { outer } : {}), tone: 'yellow' };
    const slices: AnimEffect[] = [slice, slice + 180].map(deg => ({ kind: 'cone', from: 'rahu', to: polar(deg % 360, 50), stage: 'strike', angle: 30, tone: 'yellow' }));
    const captions = [
      'Two opposite pizza slices hit from Rahu, then hit again 30 degrees further clockwise each time. The circle hits the middle. R1 gets the stack marker.',
      'Right behind the circle, everyone runs in and stacks on R1. The first donut hits outside you.',
      'The next donut hits further out. Step out of each yellow slice before it hits.',
      'The last donut hits the edge.',
      'Round 2: the circle hits the middle again, so the stack steps out.',
      'Step back in, right behind it, before the first donut.',
      'The next donut hits further out.',
      'The last donut hits the edge.',
    ];
    return {
      id: `${h + 2}`, label: `Round ${round}: ${band === 0 ? 'circle' : `donut ${band}`}`, moveMs: 1200,
      caption: captions[h],
      actors: h === 0 ? { range1: {} } : stacked(group, r),
      effects: [...slices, area, stackMark],
    };
  });
  return {
    id: 'rahu-wheel',
    title: 'Wheel of Torment: step by step',
    caption: 'Top-down view of the arena. Yellow, flashing white as they hit: the pizza slices and the circle and donuts. Small yellow circle: the stack marker on R1.',
    actors: [RAHU, ...PLAYERS],
    stops: [
      {
        id: '1', label: 'Teleport',
        caption: 'Everyone is teleported to the edge.',
        actors: { rahu: pt(0, 0), ...place(START.map(b => { const p = polar(b, 90); return [p.x, p.y]; })) },
      },
      ...hits,
      {
        id: '10', label: 'Stack',
        caption: 'The stack resolves on R1, shared by everyone. Wheel of Torment ends.',
        effects: [{ kind: 'burst', at: 'range1' }],
      },
    ],
  };
}

function arenaSplit(): MechanicAnimation {
  const W = 20;
  /** The two purple strips that split the arena, leaving north, east, south and west safe. */
  const strips: AnimEffect[] = [[45, 225], [135, 315]].map(([a, b]) => ({ kind: 'band', from: polar(a, 94), to: polar(b, 94), width: W, tone: 'purple', steady: true }));
  // The tank holds Rahu in the top right of the north area, as far right as still leaves room all around him.
  // The tank stands south-west of him looking out, so his back is to the wall and his attacks point into the open.
  const R = pt(16, -70);
  const cross = (degs: number[]): AnimEffect[] => degs.map(d => ({ kind: 'band', from: R, to: toward(R, d, 40), width: 16 }));
  /** Each player's three puddles, packed into the top-left corner. They stay for the whole split. */
  const PUDDLES: Spots[] = [
    [[-16, -62], [-24, -70], [-24, -54], [-24, -78], [-16, -86]],
    [[-16, -70], [-32, -70], [-24, -62], [-32, -78], [-24, -86]],
    [[-16, -78], [-40, -70], [-32, -62], [-40, -78], [-32, -86]],
  ];
  const PUDDLE_R = 4;
  const puddles = (n: number, steady: boolean): AnimEffect[] => PUDDLES.slice(0, n).flatMap((spots, i) =>
    atSpots(spots).map(at => ({ kind: 'puddle', at, r: PUDDLE_R, ...(steady || i < n - 1 ? { steady: true } : {}) })));
  // While the tank drops its puddles, Rahu follows it towards the corner.
  const chase = pt(4, -66);
  const tankBack = toward(R, 225, 20);
  const FACING = 225;
  /** The line cleave ends inside the far (north-west to south-east) strip. */
  const LINE_CLEAVE = 66;
  const slash = (): AnimEffect => ({ kind: 'cone', from: 'rahu', to: 'tank', stage: 'strike', angle: 50, r: 40 });
  // With Rahu facing south-west, the party waits on his north-east side, away from the slashes.
  const behind: Spots = [[tankBack.x, tankBack.y], ...around(R, [45, 90], 22), ...around(R, [315, 270], 20)];
  const home: Spots = [[tankBack.x, tankBack.y], ...around(R, [45, 90], 22), ...around(R, [315], 20), ...around(R, [0], 22)];
  const rings: Spots = [[tankBack.x, tankBack.y], [31.6, -85.6], [-4, -52], [25, -88], [36, -80]];
  const front: Spots = [...around(R, [180, 200, 220], 30), ...around(R, [200, 230], 40)];
  /** Every stop shows the strips, and from the first drop on, the puddles. */
  const stop = (s: AnimStop, withPuddles = true): AnimStop => ({ ...s, effects: [...strips, ...(withPuddles ? puddles(3, true) : []), ...(s.effects ?? [])] });
  return {
    id: 'rahu-arena-split',
    title: 'Arena Split: step by step',
    caption: 'Top-down view of the arena. Purple strips: the split, with north, east, south and west safe. This pull uses the north. Yellow: Rahu\'s attacks. Red: puddles and hits. Purple circles: donut rings. The tank movement and bait spots are one example: adjust them to your group.',
    actors: [RAHU, ...PLAYERS],
    stops: [
      stop({
        id: '1', label: 'Split',
        caption: 'Rahu splits the arena. The party goes north. The tank takes Rahu to its top right and looks outward, so his back is to the wall.',
        actors: { rahu: { ...pt(0, 0), facing: 0 }, ...place(home) },
      }, false),
      stop({
        id: '2', label: '1. Jump to tank',
        caption: 'Rahu jumps to the tank and hits around them.',
        actors: { rahu: { ...R, facing: FACING } },
        effects: [{ kind: 'puddle', at: 'tank', r: 14 }],
      }, false),
      ...[1, 2, 3].map((n): AnimStop => stop({
        id: `${n + 2}`, label: `2. Puddle ${n}`, moveMs: 700, holdMs: 700,
        caption: n === 1 ? 'Everyone baits 3 puddles in the top-left corner. They stay for the whole split.'
          : n === 2 ? 'Second puddle.'
          : 'Third puddle. The tank dashes as it drops, to avoid the cleave.',
        actors: { rahu: { ...chase, facing: bearingTo(chase, pt(...PUDDLES[n - 1][0])) }, ...place(PUDDLES[n - 1]) },
        effects: puddles(n, false),
      }, false)),
      stop({
        id: '6', label: '3. Cross',
        caption: 'The tank brings Rahu back to the top right, back to the wall. Stand in the gaps of his cross.',
        actors: { rahu: { ...R, facing: FACING }, ...place([...around(R, [180, 0, 270, 90], 21), ...around(R, [180], 30)]) },
        effects: cross([45, 135, 225, 315]),
      }),
      stop({
        id: '7', label: '3. Diagonal cross',
        caption: 'Then the diagonal cross. Step onto the lines of the first one.',
        actors: place([...around(R, [225, 45, 135, 315], 21), ...around(R, [225], 33)]),
        effects: cross([0, 90, 180, 270]),
      }),
      stop({
        id: '8', label: '4. Rings',
        caption: 'Donut rings: tank and melee stack in front of Rahu, healer and ranged behind him.',
        actors: place(rings),
        effects: donutsAt(rings),
      }),
      stop({
        id: '9', label: '4. Rings expand', moveMs: 300, holdMs: 1200,
        caption: 'Jump over the other group\'s rings.',
        effects: ringsAt(rings, 60, 2000),
      }),
      stop({
        id: '10', label: '5. Triple Slash',
        caption: 'Triple Slash on the tank. The party stays out of the front.',
        actors: place(behind),
        effects: [slash()],
      }),
      stop({
        id: '11', label: '5. Line cleave', moveMs: 400,
        caption: 'The last slash is a line through the tank. The tank stays put, so the line runs into the far purple strip and Rahu keeps his back to the wall. The party stays off the line.',
        effects: [{ kind: 'band', from: R, to: toward(R, FACING, LINE_CLEAVE), width: 14, tone: 'red' }],
      }),
      stop({
        id: '12', label: '6. Lasers', moveMs: 1600,
        caption: 'Lasers sweep behind Rahu and a half circle hits in front. Stand in front, just outside it.',
        actors: place(front),
        effects: [
          { kind: 'beam', from: 'rahu', fromDeg: 135, toDeg: 45 },
          { kind: 'beam', from: 'rahu', fromDeg: 315, toDeg: 405 },
          { kind: 'cone', from: 'rahu', to: tankBack, stage: 'strike', angle: 180, r: 22, tone: 'red' },
        ],
      }),
      stop({
        id: '13', label: '7. Double Slash',
        caption: 'Double Slash on the tank. Stay out of the front.',
        actors: place(behind),
        effects: [slash()],
      }),
      stop({
        id: '14', label: '8. Rings',
        caption: 'Donut rings again, in two tight groups.',
        actors: place(rings),
        effects: donutsAt(rings),
      }),
      stop({
        id: '15', label: '8. Rings expand', moveMs: 300, holdMs: 1200,
        caption: 'Jump over the other group\'s rings.',
        effects: ringsAt(rings, 60, 2000),
      }),
      {
        id: '16', label: 'Split ends',
        caption: 'Arena Split ends.',
      },
    ],
  };
}

for (const a of [eye(), donutRings(), wheel(), arenaSplit()]) save(a);
