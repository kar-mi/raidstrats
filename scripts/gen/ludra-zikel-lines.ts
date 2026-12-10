/** Generates content/raids/aion-2/ludra/animations/zikel-lines-movement.json. Run: bun scripts/gen/ludra-zikel-lines.ts */
import { writeFileSync } from 'node:fs';
import { Grid } from '../../src/lib/animation/Grid';
import { animationFile, pt } from './anim';

type P = { x: number; y: number };
const rad = (deg: number) => (deg * Math.PI) / 180;
const dir = (deg: number): P => ({ x: Math.cos(rad(deg)), y: Math.sin(rad(deg)) });
const dot = (a: P, b: P) => a.x * b.x + a.y * b.y;
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const add = (a: P, b: P, k = 1): P => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const normal = (d: P): P => ({ x: -d.y, y: d.x });

// Counter-clockwise on screen: the east end of the line turns north.
const ANGLES = [0, -45, -90, -135];
const BAND_W = 24;
const HALF = BAND_W / 2;
const TOKEN = 6.5;
const OVERLAP = 0.5; // a token may poke this far over the edge of the line
const SPACING = 10.4; // players may overlap slightly (tokens are 13 across)
// The wall repeats evenly every 35 across the whole arena, with a half bar at each end.
const GAPS = [-122.5, -87.5, -52.5, -17.5, 17.5, 52.5, 87.5, 122.5];
const GAP_W = 26;
const STEP = 25; // how far beside the line a group waits, measured between centres
const DODGE = 28; // hard mode: how far players step out of the line after the outside hit
const CHARGE_MS = 2400; // yellow lasts long enough to walk over while it fills
const MIN_SPLIT = 60; // red and blue group centres stay at least this far apart
const BAIT_R = 9;
// Phase 2 arena: a square out to the wall, two cells past the bingo grid. Ludra stands against its north side.
const ARENA = new Grid(6).wall;
const EDGE = ARENA - 8; // players stay this far in from the wall
const clampToArena = (p: P): P => ({ x: Math.max(-EDGE, Math.min(EDGE, p.x)), y: Math.max(-EDGE, Math.min(EDGE, p.y)) });
const LUDRA = pt(0, -126);
const LUDRA_R = 14;
const CENTRE_GAP = 17.5;
const SWEEPS: [P, P][] = [
  [pt(0, ARENA), pt(0, -ARENA)], // south to north
  [pt(ARENA, 0), pt(-ARENA, 0)], // east to west
  [pt(-ARENA, 0), pt(ARENA, 0)], // west to east
  [pt(0, -ARENA), pt(0, ARENA)], // north to south
];
const SWEEP_NAME = ['south to north', 'east to west', 'west to east', 'north to south'];

const red = ['p1', 'p2', 'p3', 'p4', 'p5'];
const blue = ['p6', 'p7', 'p8', 'p9', 'p10'];
const all = [...red, ...blue];
const groups = [red, blue];
const warn: string[] = [];

const wallAxis = (k: number) => { const [f, t] = SWEEPS[k]; const len = dist(f, t); return normal({ x: (t.x - f.x) / len, y: (t.y - f.y) / len }); };

/**
 * Each player's place in every line: the laser gap (its distance from the middle) and the side of the line within it.
 * Two players share each of the two inner gaps, one on each side of the line, and one takes the outer gap alone.
 * Red stands at the end of the line the line points to, blue at the other end, so the colors never meet.
 */
const SLOTS: Record<string, { gap: number; side: number }> = {
  p1: { gap: 87.5, side: -6 }, p2: { gap: 87.5, side: 6 }, p3: { gap: 122.5, side: 0 }, p4: { gap: 52.5, side: -6 }, p5: { gap: 52.5, side: 6 },
  p6: { gap: 87.5, side: -6 }, p7: { gap: 122.5, side: 0 }, p8: { gap: 87.5, side: 6 }, p9: { gap: 52.5, side: 6 }, p10: { gap: 52.5, side: -6 },
};
/** Where a player stands inside line k, unrounded. */
function slot(k: number, id: string): P {
  const d = dir(ANGLES[k]), { gap, side } = SLOTS[id];
  const at = (g: number) => {
    const along = (red.includes(id) ? 1 : -1) * g / Math.abs(dot(d, wallAxis(k)));
    return add({ x: d.x * along, y: d.y * along }, normal(d), side);
  };
  // When the line runs into Ludra, the gap under him is taken by the free gap nearest the middle instead.
  return dist(at(gap), LUDRA) < LUDRA_R + TOKEN ? at(CENTRE_GAP) : at(gap);
}
const place = (ids: string[], at: (id: string) => P): Record<string, P> => Object.fromEntries(ids.map(id => { const p = clampToArena(at(id)); return [id, pt(p.x, p.y)]; }));

const centroid = (ids: string[], pos: Record<string, P>): P => {
  const s = ids.reduce((a, id) => add(a, pos[id]), { x: 0, y: 0 });
  return { x: s.x / ids.length, y: s.y / ids.length };
};
/** An arrow from a to b, trimmed `fromPad` at the start and `toPad` at the end. */
function arrow(a: P, b: P, fromPad: number, toPad: number) {
  const len = dist(a, b), u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  return { kind: 'arrow', from: pt(a.x + u.x * fromPad, a.y + u.y * fromPad), to: pt(b.x - u.x * toPad, b.y - u.y * toPad) };
}
/** One arrow per color, between the group's centres. */
const arrows = (from: Record<string, P>, to: Record<string, P>, fromPad: number, toPad: number) =>
  groups.map(ids => arrow(centroid(ids, from), centroid(ids, to), fromPad, toPad));

function check(label: string, pos: Record<string, P>, k: number, inside: boolean) {
  const m = normal(dir(ANGLES[k]));
  const ids = Object.keys(pos);
  for (const id of ids) {
    const p = pos[id], c = Math.abs(dot(p, m));
    if (inside && c > HALF - TOKEN + OVERLAP + 0.1) warn.push(`${label} ${id} sticks out of the line (${c.toFixed(1)})`);
    if (!inside && c < HALF + TOKEN - OVERLAP - 0.1) warn.push(`${label} ${id} is in the line (${c.toFixed(1)})`);
    if (Math.max(Math.abs(p.x), Math.abs(p.y)) > ARENA - TOKEN) warn.push(`${label} ${id} is off the arena`);
    if (dist(p, LUDRA) < LUDRA_R + TOKEN) warn.push(`${label} ${id} overlaps Ludra`);
    if (inside) {
      const s = dot(p, wallAxis(k));
      if (!GAPS.some(g => Math.abs(s - g) <= GAP_W / 2 - TOKEN + 0.1)) warn.push(`${label} ${id} is not in a gap (${s.toFixed(1)})`);
    }
  }
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    if (dist(pos[ids[i]], pos[ids[j]]) < SPACING - 0.1) warn.push(`${label} ${ids[i]} and ${ids[j]} overlap`);
  }
  if (dist(centroid(red, pos), centroid(blue, pos)) < MIN_SPLIT) warn.push(`${label} red and blue are too close`);
}

const lightning = (k: number, hit: 'line' | 'outside') => {
  const d = dir(ANGLES[k]);
  // Run wall to wall across the arena, corner to corner on the diagonals.
  const s = ARENA / Math.max(Math.abs(d.x), Math.abs(d.y));
  return { kind: 'lightning', from: pt(-d.x * s, -d.y * s), to: pt(d.x * s, d.y * s), width: BAND_W, hit, ...(hit === 'line' && { chargeMs: CHARGE_MS }) };
};

// Start: two groups just south of Ludra, red east (right, facing Ludra) and blue west.
const START_SPOTS = [[0, 0], [6.5, 8.5], [6.5, -8.5], [-6.5, 8.5], [-6.5, -8.5]];
const start: Record<string, P> = {};
START_SPOTS.forEach(([x, y], i) => {
  start[red[i]] = pt(45 + x, -75 + y);
  start[blue[i]] = pt(-45 - x, -75 + y);
});
check('start', start, 0, false);

const stops: any[] = [];
const colorOf = (id: string) => (red.includes(id) ? 'red' : 'blue');
stops.push({
  id: '1',
  label: 'Start',
  caption: 'Split into two groups, just south of Ludra.',
  actors: { ludra: LUDRA, ...start },
  cases: [{ when: { colors: 'on' }, caption: 'Facing Ludra, red goes right and blue goes left.', actors: Object.fromEntries(all.map(id => [id, { color: colorOf(id) }])) }],
});

let pos = start;
ANGLES.forEach((_deg, k) => {
  const m = normal(dir(ANGLES[k]));
  const inLine = place(all, id => slot(k, id));
  // While the line is yellow, each group walks to just beside where it will step in, on the side it comes from.
  const waitSide = groups.map(ids => Math.sign(dot(centroid(ids, pos), m)));
  const lineHit = Object.assign({}, ...groups.map((ids, g) => place(ids, id => add(slot(k, id), m, waitSide[g] * STEP))));
  check(`line ${k + 1}`, lineHit, k, false);
  check(`outside ${k + 1}`, inLine, k, true);
  const n = 1 + k * 2;
  stops.push({
    id: String(n + 1),
    label: `Line ${k + 1}`,
    caption: k === 0
      ? 'A yellow line appears across the arena. While it fills in, move to your side and wait just north of it. It then strikes purple. Stay out of it.'
      : 'The next yellow line appears, 45 degrees counter-clockwise. While it fills in, move up and wait right beside it. It then strikes purple. Stay out of it.',
    moveMs: 1200,
    actors: lineHit,
    effects: [lightning(k, 'line'), ...arrows(pos, lineHit, 4, 6)],
  });
  const outsideId = String(n + 2);
  stops.push({
    id: outsideId,
    label: `Outside ${k + 1}`,
    caption: `The purple line stays on the ground for 2 seconds: step into it, with your group in a gap of the laser wall, red and blue on opposite sides. Then everything outside the line is hit, as the wall sweeps ${SWEEP_NAME[k]}.`,
    moveMs: 2000,
    actors: inLine,
    effects: [lightning(k, 'outside'), ...arrows(lineHit, inLine, 2, 7), { kind: 'sweep', from: SWEEPS[k][0], to: SWEEPS[k][1], gaps: GAPS, gapWidth: GAP_W }],
    cases: [{
      when: { mode: 'hard' },
      caption: 'Hard mode: a yellow AoE is baited on every player while you stand in the line.',
      effects: all.map(id => ({ kind: 'puddle', at: id, r: BAIT_R, tone: 'bait' })),
    }],
  });

  // Hard mode: the baited AoEs land where everyone stood, so step out of the line toward the next one
  // (after the last line, back out the side you came in from).
  const last = k === ANGLES.length - 1;
  const dodgeSide = groups.map((ids, g) => last ? waitSide[g] : Math.sign(dot(add(centroid(ids, place(ids, id => slot(k + 1, id))), centroid(ids, inLine), -1), m)));
  const dodge = Object.assign({}, ...groups.map((ids, g) => place(ids, id => add(slot(k, id), m, dodgeSide[g] * DODGE))));
  check(`dodge ${k + 1}`, dodge, k, false);
  for (const id of all) for (const at of Object.values(inLine)) {
    if (dist(dodge[id], at) < BAIT_R + TOKEN) warn.push(`dodge ${k + 1} ${id} is in an AoE`);
  }
  stops.push({
    id: `${outsideId}d`,
    label: 'Dodge',
    caption: last
      ? 'Hard mode only. Right after the last outside hit, the baited AoEs land where you stood. Step out of the line.'
      : 'Hard mode only. Right after the outside hit, the baited AoEs land where you stood. Step out of the line, toward the next one.',
    when: { mode: 'hard' },
    moveMs: 900,
    actors: dodge,
    effects: [
      ...all.map(id => ({ kind: 'puddle', at: inLine[id], r: BAIT_R })),
      // Drawn along the step itself, ignoring where the wall stops a player short.
      ...groups.map((ids, g) => { const a = centroid(ids, inLine); return arrow(a, add(a, m, dodgeSide[g] * DODGE), 2, 5); }),
    ],
  });
  pos = inLine;
});

const animation = {
  id: 'zikel-lines-movement',
  title: 'Zikel lines: movement',
  grid: 6,
  border: 'purple',
  gridLines: false,
  caption: 'The square phase 2 arena, with Ludra north. Yellow: the next line, filling in. Purple: lightning damage. Purple walls: laser sweeps; stand two to a gap, with red and blue on opposite sides. In the fight, the laser walls are thinner than drawn here.',
  options: [
    { id: 'mode', label: 'Mode', shared: true, choices: [{ id: 'normal', label: 'Normal' }, { id: 'hard', label: 'Hard' }] },
    { id: 'colors', label: 'Colors', choices: [{ id: 'off', label: 'No colors' }, { id: 'on', label: 'Red and blue' }] },
  ],
  actors: [
    { id: 'ludra', kind: 'boss', label: 'Ludra' },
    { id: 'p1', kind: 'player', label: '1', role: 'dps' },
    { id: 'p2', kind: 'player', label: '2', role: 'healer' },
    { id: 'p3', kind: 'player', label: '3', role: 'dps' },
    { id: 'p4', kind: 'player', label: '4', role: 'healer' },
    { id: 'p5', kind: 'player', label: '5', role: 'tank' },
    { id: 'p6', kind: 'player', label: '6', role: 'healer' },
    { id: 'p7', kind: 'player', label: '7', role: 'dps' },
    { id: 'p8', kind: 'player', label: '8', role: 'dps' },
    { id: 'p9', kind: 'player', label: '9', role: 'healer' },
    { id: 'p10', kind: 'player', label: '10', role: 'tank' },
  ],
  stops,
};

const WIDTH = 170;
const inline = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(inline).join(', ')}]`
  : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${inline(x)}`).join(', ')} }`
  : JSON.stringify(v);
function print(v: unknown, indent: string, prefix: string): string {
  const one = inline(v);
  if (indent.length + prefix.length + one.length <= WIDTH || !v || typeof v !== 'object') return one;
  const inner = indent + '  ';
  if (Array.isArray(v)) return `[\n${v.map(x => inner + print(x, inner, '')).join(',\n')}\n${indent}]`;
  return `{\n${Object.entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${print(x, inner, JSON.stringify(k) + ': ')}`).join(',\n')}\n${indent}}`;
}
writeFileSync(animationFile('aion-2/ludra', 'zikel-lines-movement'), print(animation, '', '') + '\n');
console.log(warn.length ? warn.join('\n') : 'all positions clear');
