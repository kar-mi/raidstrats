/** Generates content/raids/aion-2/ludra/animations/zikel-lines-movement.json. Run: bun scripts/gen-zikel-lines.ts */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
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
const ROWS = [-7, 0, 7];
const SPACING = 9.8; // players may overlap slightly (tokens are 13 across)
const GAPS = [-70, -42, -14, 14, 42, 70]; // one per grid column, 28 apart
const GAP_W = 14;
// Phase 2 arena: the square bingo grid, half-width 84 (Grid.HALF). Ludra stands against the arena wall, two cells north of it.
const SQUARE = 84;
const inSquare = (p: P) => Math.max(Math.abs(p.x), Math.abs(p.y)) <= SQUARE - TOKEN;
const LUDRA = pt(0, -126);
const SWEEPS: [P, P][] = [
  [pt(0, SQUARE), pt(0, -SQUARE)], // south to north
  [pt(SQUARE, 0), pt(-SQUARE, 0)], // east to west
  [pt(-SQUARE, 0), pt(SQUARE, 0)], // west to east
  [pt(0, -SQUARE), pt(0, SQUARE)], // north to south
];
const SWEEP_NAME = ['south to north', 'east to west', 'west to east', 'north to south'];

const red = ['p1', 'p2', 'p3', 'p4', 'p5'];
const blue = ['p6', 'p7', 'p8', 'p9', 'p10'];
const all = [...red, ...blue];
const warn: string[] = [];

const normal = (d: P): P => ({ x: -d.y, y: d.x });
const wallAxis = (k: number) => { const [f, t] = SWEEPS[k]; const len = dist(f, t); return normal({ x: (t.x - f.x) / len, y: (t.y - f.y) / len }); };

/** Spots inside the line at angle k that sit in a laser gap, on one end of the line. */
function slots(k: number, side: number): P[] {
  const d = dir(ANGLES[k]), m = normal(d), n = wallAxis(k);
  const out: P[] = [];
  for (const g of GAPS) for (const c of ROWS) {
    const t = (g - c * dot(m, n)) / dot(d, n);
    if (Math.sign(t) !== side || Math.abs(t) < 14) continue;
    const p = add({ x: d.x * t, y: d.y * t }, m, c);
    if (!inSquare(p) || dist(p, LUDRA) < 14 + TOKEN + 1) continue;
    out.push(p);
  }
  return out.sort((a, b) => Math.abs(Math.hypot(a.x, a.y) - 58) - Math.abs(Math.hypot(b.x, b.y) - 58));
}

function permutations<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map(rest => [x, ...rest]));
}

/** Gives each player one of the spots, keeping total movement small. */
function assign(ids: string[], spots: P[], from: Record<string, P>): Record<string, P> {
  const chosen: P[] = [];
  for (const s of spots) if (chosen.length < ids.length && chosen.every(c => dist(c, s) >= SPACING)) chosen.push(s);
  if (chosen.length < ids.length) throw new Error(`only ${chosen.length} spots for ${ids.join(',')}`);
  let best: P[] = chosen, cost = Infinity;
  for (const perm of permutations(chosen)) {
    const c = perm.reduce((sum, s, i) => sum + dist(s, from[ids[i]]), 0);
    if (c < cost) { cost = c; best = perm; }
  }
  return Object.fromEntries(ids.map((id, i) => [id, pt(best[i].x, best[i].y)]));
}

/** Pushes anyone standing in the line at angle k out to the nearer edge. */
function outsideOf(k: number, pos: Record<string, P>): Record<string, P> {
  const m = normal(dir(ANGLES[k]));
  const out: Record<string, P> = {};
  const inside: string[] = [];
  for (const [id, p] of Object.entries(pos)) (Math.abs(dot(p, m)) >= CLEAR ? (out[id] = p) : inside.push(id));
  // Step each one out to the nearer edge, further still if someone already stands there.
  inside.sort((a, b) => Math.abs(dot(pos[b], m)) - Math.abs(dot(pos[a], m)));
  for (const id of inside) {
    const p = pos[id], c = dot(p, m), side = Math.sign(c || 1);
    for (let target = CLEAR; ; target += 3) {
      const q = add(p, m, side * target - c);
      if (Object.values(out).every(o => dist(o, q) >= SPACING)) { out[id] = pt(q.x, q.y); break; }
    }
  }
  return out;
}

function check(label: string, pos: Record<string, P>, k: number, inside: boolean) {
  const d = dir(ANGLES[k]), m = normal(d);
  const ids = Object.keys(pos);
  for (const id of ids) {
    const p = pos[id], c = Math.abs(dot(p, m));
    if (inside && c > HALF - TOKEN + 0.01) warn.push(`${label} ${id} sticks out of the line (${c.toFixed(1)})`);
    if (!inside && c < CLEAR - 0.01) warn.push(`${label} ${id} is in the line (${c.toFixed(1)})`);
    if (!inSquare(p)) warn.push(`${label} ${id} is off the arena`);
    if (dist(p, LUDRA) < 14 + TOKEN) warn.push(`${label} ${id} overlaps Ludra`);
    if (inside) {
      const s = dot(p, wallAxis(k));
      if (!GAPS.some(g => Math.abs(s - g) <= GAP_W / 2 - TOKEN + 0.01)) warn.push(`${label} ${id} is not in a gap (${s.toFixed(1)})`);
    }
  }
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    if (dist(pos[ids[i]], pos[ids[j]]) < SPACING - 0.1) warn.push(`${label} ${ids[i]} and ${ids[j]} overlap`);
  }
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
  // Run edge to edge across the square, corner to corner on the diagonals.
  const s = SQUARE / Math.max(Math.abs(d.x), Math.abs(d.y));
  return { kind: 'lightning', from: pt(-d.x * s, -d.y * s), to: pt(d.x * s, d.y * s), width: BAND_W, hit };
};

// Start: stacked north under Ludra, red on the east half (right, facing Ludra) and blue on the west.
const start: Record<string, P> = {};
[[-33, -77], [-20, -77], [-7, -77], [-26.5, -64], [-13.5, -64]].forEach(([x, y], i) => {
  start[red[i]] = pt(-x, y);
  start[blue[i]] = pt(x, y);
});
check('start', start, 0, false);

const stops: any[] = [];
const colorOf = (id: string) => (red.includes(id) ? 'red' : 'blue');
stops.push({
  id: '1',
  label: 'Start',
  caption: 'Stack north, under Ludra.',
  actors: { ludra: LUDRA, ...start },
  cases: [{ when: { colors: 'on' }, caption: 'Facing Ludra, red goes right and blue goes left.', actors: Object.fromEntries(all.map(id => [id, { color: colorOf(id) }])) }],
});

let pos = start;
ANGLES.forEach((_deg, k) => {
  const inLine = { ...assign(red, slots(k, 1), pos), ...assign(blue, slots(k, -1), pos) };
  // Line hit: the first time, step from the stack to just north of where you'll enter; after that, stay put unless the new line reaches you.
  const lineHit = k === 0 ? outsideOf(0, Object.fromEntries(Object.entries(inLine).map(([id, p]) => [id, add(p, { x: 0, y: -1 }, 30)]))) : outsideOf(k, pos);
  check(`line ${k + 1}`, lineHit, k, false);
  check(`outside ${k + 1}`, inLine, k, true);
  const moved = Object.keys(lineHit).filter(id => dist(lineHit[id], pos[id]) > 0.05);
  stops.push({
    id: String(stops.length + 1),
    label: `Line ${k + 1}`,
    caption: k === 0
      ? 'Move to your safe spot just north of the middle. A yellow line appears across the arena, fills in, then strikes purple. Stay out of it.'
      : 'The next yellow line appears, 45 degrees counter-clockwise. It fills in, then strikes purple. Stay out of it.',
    ...(moved.length ? { actors: Object.fromEntries(moved.map(id => [id, lineHit[id]])) } : { moveMs: 400 }),
    effects: [lightning(k, 'line'), ...arrows(pos, lineHit)],
  });
  stops.push({
    id: String(stops.length + 1),
    label: `Outside ${k + 1}`,
    caption: `The purple line stays on the ground for 2 seconds: step into it, lined up with a gap in the laser wall. Then everything outside the line is hit, as the wall sweeps ${SWEEP_NAME[k]}.`,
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
  caption: 'The square phase 2 arena, with Ludra north. Yellow: the next line, filling in. Purple: lightning damage. Purple walls: laser sweeps; stand in line with a gap. In the fight, the laser walls are thinner than drawn here.',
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
