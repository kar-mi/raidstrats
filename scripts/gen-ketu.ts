/** Generates the ketu-*.json files in content/raids/aion-2/ludra/animations. Run: bun scripts/gen-ketu.ts */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contentDir } from '../src/paths';
import type { ActorState, AnimActor, AnimCase, AnimEffect, AnimOption, AnimStop, MechanicAnimation, PlayerColor, Point } from '../src/types';

const pt = (x: number, y: number): Point => ({ x, y });
const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
const bearing = (from: Point, to: Point) => Math.round((Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI + 360) % 360;

const KETU: AnimActor = { id: 'ketu', kind: 'boss', label: 'Ketu', small: true };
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
const each = (state: ActorState): Record<string, ActorState> => Object.fromEntries(ids.map(id => [id, { ...state }]));
/** The first choice is the default. */
const colorOption = (id: string, label: string, first: PlayerColor): AnimOption => {
  const choices = [{ id: 'red', label: 'Red' }, { id: 'blue', label: 'Blue' }];
  return { id, label, choices: first === 'red' ? choices : choices.reverse() };
};

const COLORS: PlayerColor[] = ['red', 'blue'];
const orbEffect = (at: Point, order: number, color: PlayerColor): AnimEffect => ({ kind: 'orb', at, order, color, ...(color === 'red' ? { eye: true } : {}) });
/** Draws orbs `first`..`last` in whichever color is selected. */
const orbCases = (orbs: Point[], first: number, last: number): AnimCase[] =>
  orbs.flatMap((at, i) => (i + 1 < first || i + 1 > last ? [] : COLORS.map(color => ({ when: { [`orb${i + 1}`]: color }, effects: [orbEffect(at, i + 1, color)] }))));
/** Everyone takes a small step, `nudge` long, to face orb n if it is red, or away from it if it is blue. */
const lookCases = (orbs: Point[], n: number, spots: Spots, nudge: number): AnimCase[] => COLORS.map(color => ({
  when: { [`orb${n}`]: color },
  caption: color === 'red' ? `Orb ${n} is red, so look at it.` : `Orb ${n} is blue, so look away from it.`,
  actors: Object.fromEntries(ids.map((id, i) => {
    const [x, y] = spots[i];
    const facing = (bearing(pt(x, y), orbs[n - 1]) + (color === 'red' ? 0 : 180)) % 360;
    const t = (facing * Math.PI) / 180;
    return [id, { x: r1(x + Math.sin(t) * nudge), y: r1(y - Math.cos(t) * nudge), facing }];
  })),
}));

function save(a: MechanicAnimation): void {
  writeFileSync(resolve(contentDir, `raids/aion-2/ludra/animations/${a.id}.json`), `${JSON.stringify(a, null, 2)}\n`);
}

function crystals(): MechanicAnimation {
  // All near the edge. The first four are inside the stacked red slices. The next ten are used in pairs, two per player; the rest are spare.
  const polar: Spots = [[140, 82], [161, 88], [188, 78], [213, 86],
    [240, 80], [263, 87], [119, 84], [99, 78], [78, 88], [58, 80], [287, 79], [309, 88], [331, 80], [354, 87],
    [15, 78], [37, 88]];
  const spots: Spots = polar.map(([deg, r]) => [r1(Math.sin((deg * Math.PI) / 180) * r), r1(-Math.cos((deg * Math.PI) / 180) * r)]);
  // Solo: the tank breaks RED inside the slices, then WEST, then THIRD. Party: every player uses a pair.
  const RED = 2, WEST = 5, THIRD = 4;
  const crystalId = (i: number) => `c${i + 1}`;
  const pair = (player: number) => [4 + player * 2, 5 + player * 2];
  /** Beside a crystal, on the side nearer Ketu and inside its green circle. */
  const beside = (i: number): [number, number] => {
    const [x, y] = spots[i], k = 1 - 7 / Math.hypot(x, y);
    return [r1(x * k), r1(y * k)];
  };
  const stack: Spots = [[-6, 58], [6, 58], [0, 48], [-3, 68], [3, 68]];
  const locked = stack.map(([x, y]) => pt(x, y));
  const cones = (to: (Point | string)[], stage: 'follow' | 'strike'): AnimEffect[] =>
    to.map(t => ({ kind: 'cone', from: pt(0, 0), to: t, stage, angle: 90, tone: 'red' }));
  const inCone = (i: number, at: [number, number]) => {
    const d = Math.abs(bearing(pt(0, 0), pt(...spots[i])) - bearing(pt(0, 0), pt(...at)));
    return Math.min(d, 360 - d) <= 45;
  };
  const brokenBy = (bait: Spots): Record<string, ActorState> =>
    Object.fromEntries(spots.flatMap((_, i) => (bait.some(at => inCone(i, at)) ? [[crystalId(i), { dead: true }]] : [])));
  const eruption = (fromS: number, toS: number) => ({ label: 'Eruption of Power', fromS, toS, totalS: 10, under: 'ketu' });
  const damage = (fromS: number, toS: number) => ({ label: 'Damage over time', fromS, toS, totalS: 6, under: 'ketu' });
  const burst = (...crystal: number[]): AnimEffect[] => crystal.map(i => ({ kind: 'burst', at: crystalId(i) }));
  const burstPairs = (n: 0 | 1) => burst(...ids.map((_, p) => pair(p)[n]));
  const used = (n: 0 | 1, state: ActorState): Record<string, ActorState> => Object.fromEntries(ids.map((_, p) => [crystalId(pair(p)[n]), { ...state }]));
  const others = ids.slice(1);
  const party = (caption: string, layer: Omit<AnimCase, 'when' | 'caption'>): AnimCase => ({ when: { variation: 'party' }, caption, ...layer });
  const solo = (caption: string, layer: Omit<AnimCase, 'when' | 'caption'>): AnimCase => ({ when: { variation: 'solo' }, caption, ...layer });
  const at = (n: 0 | 1): Spots => ids.map((_, p) => beside(pair(p)[n]));

  return {
    id: 'ketu-crystals',
    title: 'Crystal invulnerability: step by step',
    caption: 'Top-down view with Ketu in the middle. Green diamonds: crystals, each with the circle you must stand in to hit it. Red: pizza slices. Green flash: a player breaks a crystal. Blue barrier: that player is protected. Crystal spots are random; this is one example. Solo: only the tank does the mechanic, and everyone else dies and needs to res themselves after.',
    options: [{ id: 'variation', label: 'Variation', choices: [{ id: 'party', label: 'Party' }, { id: 'solo', label: 'Solo' }] }],
    actors: [KETU, ...spots.map((_, i): AnimActor => ({ id: crystalId(i), kind: 'crystal', label: 'C' })), ...PLAYERS],
    stops: [
      {
        id: '1', label: 'Crystals spawn', cast: eruption(10, 9),
        caption: '16 crystals appear at random spots near the edge. Ketu starts casting Eruption of Power, which takes 10 seconds, and a red pizza slice points from him at every player.',
        actors: {
          ketu: pt(0, 0),
          ...Object.fromEntries(spots.map(([x, y], i) => [crystalId(i), pt(x, y)])),
          ...place([[-38, 20], [38, 20], [0, 40], [-30, -16], [30, -16]]),
        },
        effects: cones(ids, 'follow'),
      },
      {
        id: '2', label: 'Bait south', moveMs: 2400, cast: eruption(9, 4),
        caption: 'Everyone stacks south of Ketu so the slices overlap. Use the Eruption of Power cast to time it: the slices lock in place with about 4 seconds left.',
        actors: place(stack),
        effects: cones(ids, 'follow'),
      },
      {
        id: '3', label: 'Slices lock', cast: eruption(4, 3),
        caption: 'About 4 seconds left: the slices stop following players.',
        effects: cones(locked, 'follow'),
        cases: [
          party('Step out of the red.', { actors: place([[-57, 25], [57, 25], [52, 2], [-52, 2], [-38, -18]]) }),
          solo('Everyone stays in the red. The tank hits a crystal there once.', {
            actors: { ...place([beside(RED), [10, 58], [0, 46], [-14, 52], [16, 70]]), [crystalId(RED)]: { cracked: true } },
          }),
        ],
      },
      {
        id: '4', label: 'About to hit', moveMs: 800, cast: eruption(3, 2.2),
        caption: 'The slices are about to hit.',
        effects: cones(locked, 'follow'),
        cases: [
          party('Stay out of the red.', {}),
          solo('Just before they do, the tank breaks the crystal and is protected for 4 seconds.', {
            actors: { [crystalId(RED)]: { dead: true }, tank: { invuln: true } }, effects: burst(RED),
          }),
        ],
      },
      {
        id: '5', label: 'Slices hit', moveMs: 200, cast: eruption(2.2, 2),
        caption: 'The slices hit. Crystals broken by the red protect nobody.',
        actors: brokenBy(stack),
        effects: cones(locked, 'strike'),
        cases: [
          party('Losing too many may leave players without one.', {}),
          solo('The tank is protected and lives. Everyone else dies.', { actors: Object.fromEntries(others.map(id => [id, { dead: true }])) }),
        ],
      },
      {
        id: '6', label: 'Next crystal', moveMs: 1500, cast: eruption(2, 0.5),
        caption: 'Stand inside a crystal\'s green circle and hit it once.',
        cases: [
          party('Each player uses their own. Save the second hit until the damage starts.', { actors: { ...place(at(0)), ...used(0, { cracked: true }) } }),
          solo('The tank dashes to one in the west while still protected.', { actors: { tank: pt(...beside(WEST)), [crystalId(WEST)]: { cracked: true } } }),
        ],
      },
      {
        id: '7', label: 'Damage starts', moveMs: 800, cast: damage(6, 6),
        caption: 'Eruption of Power finishes and about 6 seconds of damage begins.',
        cases: [
          party('Break your crystal now. Only the player who breaks it is protected, for 4 seconds.', { actors: { ...used(0, { dead: true }), ...each({ invuln: true }) }, effects: burstPairs(0) }),
          solo('The tank is still protected by the first crystal.', {}),
        ],
      },
      {
        id: '8', label: 'Stay protected', moveMs: 1500, cast: damage(6, 4.5),
        caption: 'Protection must not run out.',
        cases: [
          party('Go to your second crystal and hit it once.', { actors: { ...place(at(1)), ...used(1, { cracked: true }) } }),
          solo('The tank breaks the west crystal before the first 4 seconds end.', { actors: { [crystalId(WEST)]: { dead: true } }, effects: burst(WEST) }),
        ],
      },
      {
        id: '9', label: 'Stay protected', moveMs: 1500, cast: damage(4.5, 3),
        caption: 'About 3 seconds of damage left.',
        cases: [
          party('Break your second crystal before the first 4 seconds end.', { actors: used(1, { dead: true }), effects: burstPairs(1) }),
          solo('The tank goes to a third crystal and hits it once.', { actors: { tank: pt(...beside(THIRD)), [crystalId(THIRD)]: { cracked: true } } }),
        ],
      },
      {
        id: '10', label: 'Last seconds', moveMs: 2000, cast: damage(3, 1),
        caption: 'About 1 second of damage left.',
        cases: [
          party('Everyone is still protected by their second crystal.', {}),
          solo('The tank breaks the third crystal before the second 4 seconds end.', { actors: { [crystalId(THIRD)]: { dead: true } }, effects: burst(THIRD) }),
        ],
      },
      {
        id: '11', label: 'Damage ends', moveMs: 1000, cast: damage(1, 0),
        caption: 'The damage ends.',
        cases: [party('Each player needed 2 crystals.', {}), solo('The tank needed 3 crystals, because the first was used in the red.', {})],
      },
      {
        id: '12', label: 'Back to the fight',
        caption: 'The mechanic is over.',
        actors: each({ invuln: false }),
        cases: [
          party('Return to Ketu.', { actors: place([[0, 34], [-24, 30], [24, 30], [-40, 14], [40, 14]]) }),
          solo('Everyone else needs to res themselves.', { actors: Object.fromEntries(others.map(id => [id, { dead: false }])) }),
        ],
      },
    ],
  };
}

function gaze(second: boolean): MechanicAnimation {
  const ADDS: Spots = [[-42, 73], [44, 72], [-4, 90], [62, 56],
    [-68, 30], [68, 30], [-34, 44], [30, 48],
    [-74, -20], [74, -20], [-44, -4], [44, -2],
    [-38, -58], [40, -56], [0, -72]];
  const addId = (n: number) => `a${n}`;
  const dead = (first: number, last: number): Record<string, ActorState> =>
    Object.fromEntries(ADDS.flatMap((_, i) => (i + 1 >= first && i + 1 <= last ? [[addId(i + 1), { dead: true }]] : [])));
  const shot = (from: string, n: number): AnimEffect => ({ kind: 'shot', from, to: pt(...ADDS[n - 1]) });
  const centre = pt(0, 0);
  const CENTRE_R = 24;
  const puddle: AnimEffect = { kind: 'puddle', at: centre, r: CENTRE_R, steady: true };
  const safe: AnimEffect = { ...puddle, tone: 'safe' };
  const slices = (from: number, to: number): AnimEffect[] => [
    { kind: 'slice', from: centre, fromDeg: from, toDeg: to },
    { kind: 'slice', from: centre, fromDeg: 360 - from, toDeg: 360 - to },
    puddle,
  ];
  const north: Spots = [[-5, -58], [0, -44], [5, -58], [-6, -72], [6, -72]];
  const orbs = [pt(-9, -90), pt(9, -90)]; // Always north.
  const NUDGE = 3;

  const stops: AnimStop[] = [
    {
      id: '1', label: 'Start south',
      caption: 'Ketu is gone, and a puddle that players cannot enter covers the middle. Adds appear around the arena. The party starts in the south.',
      actors: {
        ...Object.fromEntries(ADDS.map(([x, y], i) => [addId(i + 1), pt(x, y)])),
        ...place([[-20, 66], [0, 58], [20, 66], [-8, 74], [8, 74]]),
      },
      effects: [puddle],
    },
    {
      id: '2', label: 'Laser wave',
      caption: '2 seconds in, one laser wave sweeps from south to north. Stand in one of its evenly spaced gaps. Start on the south adds: the tank and melee dash to theirs, and ranged players shoot theirs.',
      actors: { ...place([[-37.5, 60], [-12.5, 45], [37.5, 60], [-12.5, 62], [12.5, 62]]), ...dead(1, 4) },
      effects: [
        { kind: 'sweep', from: pt(0, 100), to: pt(0, -100), gaps: [-87.5, -62.5, -37.5, -12.5, 12.5, 37.5, 62.5, 87.5], gapWidth: 17 },
        puddle, shot('range1', 3), shot('range2', 4),
      ],
    },
    {
      id: '3', label: 'White slices',
      caption: '4 seconds in, two white slices start in the south. Leave the south before they appear, killing adds as you go.',
      actors: { ...place([[-56, 22], [-38, 6], [56, 22], [-30, 22], [30, 22]]), ...dead(5, 8) },
      effects: [...slices(180, 180), shot('range1', 7), shot('range2', 8)],
    },
    {
      id: '4', label: 'Move north', moveMs: 2160,
      caption: 'One slice turns clockwise and the other counterclockwise. Stay ahead of both and keep killing adds.',
      actors: { ...place([[-62, -14], [-30, -36], [62, -14], [-34, -16], [34, -16]]), ...dead(9, 12) },
      effects: [...slices(180, 240), shot('range1', 11), shot('range2', 12)],
    },
    {
      id: '5', label: 'Last adds', moveMs: 1080,
      caption: 'The slices close in from both sides. Kill the last adds in the north.',
      actors: { ...place([[-30, -46], [0, -54], [30, -46], [-8, -40], [10, -40]]), ...dead(13, 15) },
      effects: [...slices(240, 270), shot('range1', 15), shot('range2', 15)],
    },
    {
      // The cones are 60% of the way round when this starts.
      id: '6', label: second ? 'First orb' : 'North', moveMs: 1620,
      caption: second ? 'About 60% of the way through the cones, the first orb appears in the north. Keep moving north and take a small step to turn the right way.' : 'Move into the north while the slices close in.',
      actors: place(north),
      effects: slices(270, 315),
      ...(second ? { cases: [...orbCases(orbs, 1, 1), ...lookCases(orbs, 1, north, NUDGE)] } : {}),
    },
    {
      // And 90% here.
      id: '7', label: second ? 'Second orb' : 'North safe spot', moveMs: 540,
      caption: `${second ? 'The second orb appears near the end, also in the north. ' : ''}The slices stop without touching, leaving a safe gap about 30 degrees wide in the north.`,
      effects: slices(315, 330),
      ...(second ? { cases: [...orbCases(orbs, 2, 2), ...lookCases(orbs, 2, north, NUDGE)] } : {}),
    },
    {
      id: '8', label: 'Green circle',
      caption: 'The slices are gone and the middle puddle turns into a green safe circle. Everyone moves in.',
      actors: Object.fromEntries(Object.entries(place([[-13, -2], [0, 0], [13, -2], [-7, -13], [7, -13]])).map(([id, s]) => [id, { ...s, facing: null }])),
      effects: [safe],
    },
    {
      id: '9', label: 'Heavy damage',
      caption: 'Heavy damage hits. Stay in the green circle while the cleric heals the party.',
      effects: [{ kind: 'donut', inner: CENTRE_R }, safe],
    },
  ];
  return {
    id: second ? 'ketu-gaze-2' : 'ketu-gaze-1',
    title: `Abyssal Gaze ${second ? 2 : 1}: step by step`,
    caption: `Top-down view. Red circle in the middle: a puddle you cannot enter. Add spots are random; this is one example. White: rotating slices. Purple: the laser wave.${second ? ' White pointers show which way players look. Orb spots and timing are examples.' : ''}`,
    ...(second ? { options: [colorOption('orb1', 'Orb 1', 'red'), colorOption('orb2', 'Orb 2', 'blue')] } : {}),
    actors: [...ADDS.map((_, i): AnimActor => ({ id: addId(i + 1), kind: 'add', label: 'A' })), ...PLAYERS],
    stops,
  };
}

function orbs(): MechanicAnimation {
  const home = pt(8, -6);
  const at = [pt(24, -32), pt(40, -20), pt(-28, 26)]; // Two north-east, slightly offset, and one south-west.
  const spots: Spots = [[6, 16], [28, 36], [24, 8], [38, 20], [14, 31]];
  return {
    id: 'ketu-orbs',
    title: 'Red and blue orbs: step by step',
    caption: 'Top-down view showing a set of 3 orbs. Orbs appear near the middle. Here two are close together in the north-east and one is south-west; these spots are examples. White pointers show which way players look.',
    options: (['red', 'red', 'blue'] as const).map((color, i) => colorOption(`orb${i + 1}`, `Orb ${i + 1}`, color)),
    actors: [KETU, ...PLAYERS],
    stops: [
      { id: '1', label: 'Before', caption: 'Remember where Ketu is standing. He returns to this spot later.', actors: { ketu: home, ...place(spots) } },
      ...[1, 2, 3].map((n): AnimStop => ({
        id: String(n + 1), label: `Orb ${n} appears`, moveMs: 500,
        caption: n === 1 ? 'Ketu disappears and the first orb appears nearby. Remember the order.' : `Orb ${n} appears.`,
        ...(n === 1 ? { actors: { ketu: { hidden: true } } } : {}),
        cases: orbCases(at, 1, n),
      })),
      ...[1, 2, 3].map((n): AnimStop => ({
        id: String(n + 4), label: `Resolve orb ${n}`, moveMs: 700,
        caption: 'Resolve the orbs in the order they appeared. Take a small step to turn.',
        cases: [...orbCases(at, n, 3), ...lookCases(at, n, spots, 5)],
      })),
      {
        id: '8', label: 'Donut',
        caption: 'After 3 orbs, Ketu returns to the spot where he disappeared. Run close to him, inside the donut safe spot.',
        actors: { ketu: { hidden: false }, ...Object.fromEntries(ids.map((id, i) => [id, { ...pt(...([[8, 15], [21, 13], [27, 1], [-5, 13], [-11, 1]] as Spots)[i]), facing: null }])) },
        effects: [{ kind: 'donut', inner: 32, outer: 200, at: home }],
      },
    ],
  };
}

function fallingOrbs(): MechanicAnimation {
  const at: Record<string, Point>[] = [
    { cardinal: pt(0, -62), intercardinal: pt(-44, -44) },
    { cardinal: pt(62, 0), intercardinal: pt(44, 44) },
  ];
  const start: Spots = [[0, -24], [-14, 34], [14, 24], [-30, 22], [30, 30]];
  const kinds = [{ id: 'cardinal', label: 'Cardinal' }, { id: 'intercardinal', label: 'Intercardinal' }];
  const collectors: Record<string, string> = { ranged: 'range1', tank: 'tank' };
  const orbCase = (n: number, kind: string): AnimCase => ({ when: { [`orb${n + 1}`]: kind }, effects: [{ kind: 'orb', at: at[n][kind] }] });
  const shown: AnimCase[] = at.flatMap((_, n) => kinds.map(k => orbCase(n, k.id)));
  /** Who goes to which orb, for each combination: the first orb's collector is a choice, and R2 always takes the second. */
  const takes = (make: (id: string, to: Point) => Omit<AnimCase, 'when'>): AnimCase[] => kinds.flatMap(k => [
    ...Object.entries(collectors).map(([choice, id]) => ({ when: { orb1: k.id, first: choice }, ...make(id, at[0][k.id]) })),
    { when: { orb2: k.id }, ...make('range2', at[1][k.id]) },
  ]);
  return {
    id: 'ketu-falling-orbs',
    title: 'Falling orbs: step by step',
    caption: 'Top-down view with Ketu in the middle. Each orb can land on a cardinal or an intercardinal, in any combination. Spots and collectors are examples.',
    options: [
      { id: 'orb1', label: 'Orb 1', choices: kinds },
      { id: 'orb2', label: 'Orb 2', choices: [...kinds].reverse() },
      { id: 'first', label: 'Orb 1 taken by', choices: [{ id: 'ranged', label: 'Ranged' }, { id: 'tank', label: 'Tank' }] },
    ],
    actors: [KETU, ...PLAYERS],
    stops: [
      { id: '1', label: 'Callout', caption: 'Ketu says "Sink silently and perish". He may use any basic attack at the same time.', actors: { ketu: pt(0, 0), ...place(start) } },
      { id: '2', label: 'Orbs fall', caption: 'Two orbs fall at random spots. One player goes to each.', cases: [...shown, ...takes((id, to) => ({ effects: [{ kind: 'arrow', from: id, to }] }))] },
      { id: '3', label: 'Collect', caption: 'Both orbs are collected. Everyone else keeps fighting and dodges the basic attack.', cases: [...shown, ...takes((id, to) => ({ actors: { [id]: to } }))] },
      { id: '4', label: 'Done', caption: 'The orbs are gone. Go back to your spots.', actors: place(start) },
    ],
  };
}

[crystals(), gaze(false), gaze(true), orbs(), fallingOrbs()].forEach(save);
