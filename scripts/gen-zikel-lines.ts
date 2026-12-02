/** Generates content/raids/aion-2/ludra/animations/zikel-lines-movement.json. Run: bun scripts/gen-zikel-lines.ts */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Grid } from '../src/lib/animation/Grid';
import { contentDir } from '../src/paths';

type P = { x: number; y: number };
const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
const pt = (x: number, y: number): P => ({ x: r1(x), y: r1(y) });
const rad = (deg: number) => (deg * Math.PI) / 180;
const dir = (deg: number): P => ({ x: Math.cos(rad(deg)), y: Math.sin(rad(deg)) });
const dot = (a: P, b: P) => a.x * b.x + a.y * b.y;
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const add = (a: P, b: P, k = 1): P => ({ x: a.x + b.x * k, y: a.y + b.y * k });

// Counter-clockwise on screen: the east end of the line turns north.
const ANGLES = [0, -45, -90, -135];
const BAND_W = 30;
const HALF = BAND_W / 2;
const TOKEN = 6.5;
const CLEAR = HALF + TOKEN + 1.5; // centre distance from the line axis to be safely outside it
const SPACING = 10.4; // players may overlap slightly (tokens are 13 across)
// The wall repeats evenly every 35 across the whole arena, with a half bar at each end.
const GAPS = [-122.5, -87.5, -52.5, -17.5, 17.5, 52.5, 87.5, 122.5];
const GAP_W = 26;
const STEP = 32; // how far beside the line a group waits, measured between centres
const CHARGE_MS = 2400; // yellow lasts long enough to walk over while it fills
const MIN_SPLIT = 60; // red and blue group centres stay at least this far apart
// Phase 2 arena: a square out to the wall, two cells past the bingo grid. Ludra stands against its north side.
const ARENA = new Grid(6).wall;
const inArena = (p: P) => Math.max(Math.abs(p.x), Math.abs(p.y)) <= ARENA - TOKEN;
const LUDRA = pt(0, -126);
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
const warn: string[] = [];

const normal = (d: P): P => ({ x: -d.y, y: d.x });
const wallAxis = (k: number) => { const [f, t] = SWEEPS[k]; const len = dist(f, t); return normal({ x: (t.x - f.x) / len, y: (t.y - f.y) / len }); };

// Group centres inside each line, all about the same distance from mid and each lined up with a gap.
const RED_AT = [pt(87.5, 0), pt(52.5, -52.5), pt(0, -87.5), pt(-52.5, -52.5)];
const BLUE_AT = [pt(-87.5, 0), pt(-52.5, 52.5), pt(0, 87.5), pt(52.5, 52.5)];

/** Five spots around a centre, inside the line at angle k and all in one laser gap. */
function formation(k: number, centre: P): P[] {
  const d = dir(ANGLES[k]), m = normal(d), n = wallAxis(k);
  const diagonal = ANGLES[k] % 90 !== 0;
  // On a diagonal, lean the group along the gap rather than square to the line.
  const lean = -Math.sign(dot(d, n) * dot(m, n));
  const offsets = diagonal
    ? [[0, 0], [6, 8.5 * lean], [17.5, 8.5 * lean], [-6, -8.5 * lean], [-17.5, -8.5 * lean]]
    : [[0, 0], [6.5, 8.5], [6.5, -8.5], [-6.5, 8.5], [-6.5, -8.5]];
  return offsets.map(([t, c]) => add(add(centre, d, t), m, c));
}

function permutations<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map(rest => [x, ...rest]));
}

/** Gives each player one of the spots, keeping total movement small. */
function assign(ids: string[], spots: P[], from: Record<string, P>): Record<string, P> {
  let best: P[] = spots, cost = Infinity;
  for (const perm of permutations(spots)) {
    const c = perm.reduce((sum, s, i) => sum + dist(s, from[ids[i]]), 0);
    if (c < cost) { cost = c; best = perm; }
  }
  return Object.fromEntries(ids.map((id, i) => [id, pt(best[i].x, best[i].y)]));
}

function check(label: string, pos: Record<string, P>, k: number, inside: boolean) {
  const d = dir(ANGLES[k]), m = normal(d);
  const ids = Object.keys(pos);
  for (const id of ids) {
    const p = pos[id], c = Math.abs(dot(p, m));
    if (inside && c > HALF - TOKEN + 0.1) warn.push(`${label} ${id} sticks out of the line (${c.toFixed(1)})`);
    if (!inside && c < CLEAR - 0.01) warn.push(`${label} ${id} is in the line (${c.toFixed(1)})`);
    if (!inArena(p)) warn.push(`${label} ${id} is off the arena`);
    if (dist(p, LUDRA) < 14 + TOKEN) warn.push(`${label} ${id} overlaps Ludra`);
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

const centroid = (ids: string[], pos: Record<string, P>): P => {
  const s = ids.reduce((a, id) => add(a, pos[id]), { x: 0, y: 0 });
  return { x: s.x / ids.length, y: s.y / ids.length };
};
function arrows(from: Record<string, P>, to: Record<string, P>) {
  return [red, blue].flatMap(ids => {
    const a = centroid(ids, from), b = centroid(ids, to), len = dist(a, b);
    if (len < 24) return [];
    const u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len }, pad = 11;
    return [{ kind: 'arrow', from: pt(a.x + u.x * pad, a.y + u.y * pad), to: pt(b.x - u.x * pad, b.y - u.y * pad) }];
  });
}

const lightning = (k: number, hit: 'line' | 'outside') => {
  const d = dir(ANGLES[k]);
  // Run wall to wall across the arena, corner to corner on the diagonals.
  const s = ARENA / Math.max(Math.abs(d.x), Math.abs(d.y));
  return { kind: 'lightning', from: pt(-d.x * s, -d.y * s), to: pt(d.x * s, d.y * s), width: BAND_W, hit, ...(hit === 'line' && { chargeMs: CHARGE_MS }) };
};

// Start: two groups just south of Ludra, red east (right, facing Ludra) and blue west.
const start: Record<string, P> = {};
formation(0, pt(45, -75)).forEach((p, i) => {
  start[red[i]] = pt(p.x, p.y);
  start[blue[i]] = pt(-p.x, p.y);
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
  const inLine = { ...assign(red, formation(k, RED_AT[k]), pos), ...assign(blue, formation(k, BLUE_AT[k]), pos) };
  // While the line is yellow, each group walks to just beside where it will step in, on the side it comes from.
  const m = normal(dir(ANGLES[k]));
  const lineHit = Object.fromEntries([red, blue].flatMap(ids => {
    const side = Math.sign(dot(centroid(ids, pos), m));
    return ids.map(id => { const p = add(inLine[id], m, side * STEP); return [id, pt(p.x, p.y)]; });
  }));
  check(`line ${k + 1}`, lineHit, k, false);
  check(`outside ${k + 1}`, inLine, k, true);
  stops.push({
    id: String(stops.length + 1),
    label: `Line ${k + 1}`,
    caption: k === 0
      ? 'A yellow line appears across the arena. While it fills in, move to your side and wait just north of it. It then strikes purple. Stay out of it.'
      : 'The next yellow line appears, 45 degrees counter-clockwise. While it fills in, move up and wait right beside it. It then strikes purple. Stay out of it.',
    moveMs: 1200,
    actors: lineHit,
    effects: [lightning(k, 'line'), ...arrows(pos, lineHit)],
  });
  stops.push({
    id: String(stops.length + 1),
    label: `Outside ${k + 1}`,
    caption: `The purple line stays on the ground for 2 seconds: step into it, with your whole group in one gap of the laser wall. Then everything outside the line is hit, as the wall sweeps ${SWEEP_NAME[k]}.`,
    moveMs: 2000,
    actors: inLine,
    effects: [lightning(k, 'outside'), ...arrows(lineHit, inLine), { kind: 'sweep', from: SWEEPS[k][0], to: SWEEPS[k][1], gaps: GAPS, gapWidth: GAP_W }],
  });
  pos = inLine;
});

const animation = {
  id: 'zikel-lines-movement',
  title: 'Zikel lines: movement',
  grid: 6,
  caption: 'The square phase 2 arena, with Ludra north. Yellow: the next line, filling in. Purple: lightning damage. Purple walls: laser sweeps; stand with your group in one gap. In the fight, the laser walls are thinner than drawn here.',
  options: [{ id: 'colors', label: 'Colors', choices: [{ id: 'off', label: 'No colors' }, { id: 'on', label: 'Red and blue' }] }],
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

const WIDTH = 160;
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
writeFileSync(resolve(contentDir, 'raids/aion-2/ludra/animations/zikel-lines-movement.json'), print(animation, '', '') + '\n');
console.log(warn.length ? warn.join('\n') : 'all positions clear');
