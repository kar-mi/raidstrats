/**
 * Generates the animations in content/raids/aion-2/bargott/animations. Run: bun scripts/gen/bargott.ts
 * Layouts are examples, not measured arena coordinates.
 */
import type { ActorState, AnimActor, AnimCase, AnimEffect, AnimStop, MechanicAnimation, PlayerColor, Point, PuddleEffect } from '../../src/types';
import { Grid } from '../../src/lib/animation/Grid';
import { bearingTo, polar, pt, saveAnimations } from './anim';

const ORIGIN = pt(0, 0);
/** The square Bargott arena: a 5×5 grid with its wall at ±151.2. Grid lines are hidden. */
const SQUARE = { grid: 5, gridLines: false };
const WALL = new Grid(SQUARE.grid).wall;

/** The event raid runs with ten players; most mechanics need only eight, so players 9 and 10 often wait. */
const PLAYERS: AnimActor[] = Array.from({ length: 10 }, (_, i) => ({ id: `p${i + 1}`, kind: 'player', label: `${i + 1}`, role: i === 0 ? 'tank' : i === 1 ? 'healer' : 'dps' }));
/** Positions for p1, p2, … in order. */
const positions = (spots: Point[]): Record<string, ActorState> => Object.fromEntries(spots.map((p, i) => [`p${i + 1}`, p]));
/** Everyone evenly spaced on a circle around the centre. */
const spread = (r: number) => positions(PLAYERS.map((_, i) => polar((i * 360) / PLAYERS.length, r)));
/** Everyone packed in two rows of five around `at`. */
const cluster = (at: Point) => positions(PLAYERS.map((_, i) => pt(at.x + ((i % 5) - 2) * 5.5, at.y + (Math.floor(i / 5) - 0.5) * 7)));
const puddle = (at: Point | string, r = 10, tone?: PuddleEffect['tone']): AnimEffect => ({ kind: 'puddle', at, r, ...(tone ? { tone } : {}), steady: true });
/** An arena-wide hit that flashes in its own color. */
const flash = (tone: 'dark' | 'red' = 'red'): AnimEffect => ({ kind: 'puddle', at: ORIGIN, r: 100, tone, pulse: true });
const bomb = (id: string): AnimActor => ({ id, kind: 'bomb', label: 'Bomb' });
/** Hidden points where each player's line attack locked, so the projectiles keep flying there after the player dodges. */
const TARGETS: AnimActor[] = PLAYERS.map((_, i) => ({ id: `target${i}`, kind: 'orb', label: 'Locked attack position' }));
const locked = (spots: Point[]) => Object.fromEntries(spots.map((p, i) => [`target${i}`, { ...p, hidden: true }]));
/** Small red projectiles from the boss along every locked lane. They miss. */
const strikes = (): AnimEffect[] => PLAYERS.map((_, i) => ({ kind: 'line', from: 'boss', to: `target${i}`, extend: true, castMs: 3000, result: 'miss', projectile: true }));
const lanes = (spots: Point[], width = 6): AnimEffect[] => spots.map(to => ({ kind: 'lane', from: 'boss', to, width, extend: true }));

type Layout = Partial<Pick<MechanicAnimation, 'grid' | 'gridLines' | 'options'>>;
const animation = (id: string, title: string, caption: string, extra: AnimActor[] = [], layout: Layout = {}): MechanicAnimation =>
  ({ id, title, caption, ...layout, actors: [{ id: 'boss', kind: 'boss', label: 'Boss' }, ...PLAYERS, ...extra], stops: [] });
/** Appends a stop, numbering it after the ones before. */
const add = (a: MechanicAnimation, stop: Omit<AnimStop, 'id'>) => { a.stops.push({ id: String(a.stops.length + 1), ...stop }); };

function boulders(): MechanicAnimation {
  const rocks = [pt(-65, -48), pt(-74, -12), pt(69, 28), pt(44, 65), pt(-30, 12), pt(24, -30)];
  /** Baiters 1–4 stand just inside the four outer boulders. */
  const bait = rocks.slice(0, 4).map(p => pt(p.x * 0.78, p.y * 0.78));
  const others = [pt(-10, 42), pt(6, 44), pt(-9, 59), pt(8, 61), pt(-24, 52), pt(22, 52)];
  const a = animation(
    'klawfly-boulders',
    'Boulders: destroy four, preserve cover',
    'Example RNG layout: two outer pairs and two separated inner boulders. Gold overhead numbers mark the four baiters; the numbers inside tokens identify players.',
    rocks.map((_, i) => ({ id: `b${i}`, kind: 'boulder', label: 'Boulder' })),
  );
  add(a, {
    label: 'Marked players ready',
    caption: 'Marked players 1–4 pre-position beside the outer boulders. Everyone else stays clear of the jumps.',
    actors: {
      boss: { ...pt(0, -58), facing: 180 },
      ...positions([...bait, ...others]),
      ...Object.fromEntries(bait.map((p, i) => [`p${i + 1}`, { ...p, marker: i + 1 }])),
      ...Object.fromEntries(rocks.map((p, i) => [`b${i}`, p])),
    },
  });
  rocks.slice(0, 4).forEach((p, i) => {
    add(a, { label: `Bait ${i + 1}`, caption: `Overhead marker ${i + 1} is next. Hold beside the chosen outer boulder.`, effects: [{ kind: 'arrow', from: 'boss', to: `p${i + 1}` }] });
    add(a, {
      label: `Jump ${i + 1}`,
      caption: `Klawfly jumps to baiter ${i + 1} and breaks the boulder.`,
      moveMs: 900,
      actors: { boss: bait[i], [`b${i}`]: { dead: true }, [`p${i + 1}`]: { marker: null } },
      effects: [puddle(p, 20)],
    });
  });
  add(a, { label: 'Klawfly returns to center', caption: 'After the fourth jump, Klawfly jumps back to the middle before charging the lethal attack.', moveMs: 900, actors: { boss: ORIGIN } });
  add(a, {
    label: 'Hide behind the boulder',
    caption: 'Everyone except player 8 hides behind the inner boulder, with it between them and Klawfly. Player 8 stays exposed as a failure example.',
    actors: { ...cluster(pt(-66, 26)), p8: pt(40, 48) },
  });
  add(a, {
    label: 'Lethal attack breaks the boulders',
    caption: 'The final hit breaks both remaining boulders. The sheltered players survive behind cover; exposed player 8 dies.',
    moveMs: 0,
    holdMs: 1500,
    actors: { b4: { dead: true }, b5: { dead: true }, p8: { dead: true } },
    effects: [flash()],
  });
  add(a, { label: 'Cover saves the party', caption: 'Both remaining boulders are broken. The nine sheltered players survived; player 8 died outside cover.' });
  return a;
}

function orbs(): MechanicAnimation {
  /** Klawfly faces south, so orb 1 leaves south and the rest follow clockwise. */
  const orbPoint = (degrees: number, radius: number) => polar(180 + degrees, radius);
  const orbs: AnimActor[] = PLAYERS.slice(0, 8).map((_, i) => ({ id: `o${i}`, kind: 'orb', label: `Orb ${i + 1}` }));
  const a = animation(
    'klawfly-orbs',
    'Eight orbs: wait for purple',
    'Assign 1–8 clockwise from the boss’s facing (south in this example). Purple is safe; orange deals high party damage. Players 9 and 10 are spares and wait near the wall between lanes. Orb speed and travel distances are schematic.',
    orbs,
    { options: [{ id: 'collection', label: 'Collection', choices: [{ id: 'safe', label: 'Wait for purple' }, { id: 'shortcut', label: 'Event: player 2 takes orange' }] }] },
  );
  // Spares stand near the wall, between two orb lanes, clear of every orb's path.
  const idle = [orbPoint(32, 92), orbPoint(212, 92)];
  /** Players before `first` have collected and drift back in; the rest walk outward beside their lane. */
  const tracking = (first: number, r: number) =>
    positions(PLAYERS.map((_, i) => (i >= 8 ? idle[i - 8] : i < first ? orbPoint(i * 45, Math.max(20, r - 18)) : orbPoint(i * 45 + 14, r + 12))));
  const remaining = (first: number, radius: number, color: PlayerColor) =>
    Object.fromEntries(orbs.slice(first).map((o, j) => [o.id, { ...orbPoint((first + j) * 45, radius), color }]));
  const safeOnly = { when: { collection: 'safe' } };

  add(a, {
    label: 'Orbs spawn',
    caption: 'At 50%, eight orbs emerge from the boss. Stay beside your orb’s lane and move outward with it; do not stand in its path before your turn.',
    actors: { boss: { ...ORIGIN, facing: 180 }, ...tracking(0, 12), ...Object.fromEntries(orbs.map((o, i) => [o.id, { ...orbPoint(i * 45, 12), color: 'dark' }])) },
  });
  for (let i = 0; i < 8; i++) {
    const radius = 20 + i * 8;
    if (i === 1) {
      add(a, {
        label: '2 takes orange',
        when: { collection: 'shortcut' },
        caption: 'Event only: player 2 immediately steps into orange. The party takes high damage. Everyone else keeps moving beside the remaining orbs and waits for purple.',
        moveMs: 200,
        actors: { ...tracking(2, 22), p2: orbPoint(45, 22), o1: { ...orbPoint(45, 22), dead: true }, ...remaining(2, 22, 'orange') },
        effects: [flash()],
      });
    }
    add(a, {
      label: `${i + 1}: intercept purple`,
      ...(i === 1 ? safeOnly : {}),
      caption: `Player ${i + 1} steps sideways into their purple orb. The other players continue moving outward beside their own lanes.`,
      moveMs: 650,
      actors: { ...tracking(i, radius), [`p${i + 1}`]: orbPoint(i * 45, radius), [`o${i}`]: { ...orbPoint(i * 45, radius), dead: true }, ...remaining(i + 1, radius, 'orange') },
    });
    if (i === 7) continue;
    add(a, {
      label: 'Track orange orbs',
      ...(i === 0 ? safeOnly : {}),
      caption: 'Keep moving outward beside the orange orbs. Watch their color; only step into your lane when it is your turn and the orb is purple.',
      moveMs: 2000,
      holdMs: 0,
      actors: { ...tracking(i + 1, radius + 4), ...remaining(i + 1, radius + 4, 'orange') },
    });
    add(a, {
      label: 'Purple again',
      ...(i === 0 ? safeOnly : {}),
      caption: 'The remaining orbs are safe to collect again.',
      moveMs: 0,
      holdMs: 200,
      actors: remaining(i + 1, radius + 4, 'dark'),
    });
  }
  add(a, { label: 'All collected', caption: 'All eight orbs are collected before reaching the edge.' });
  return a;
}

function colors(): MechanicAnimation {
  type Tone = 'dark' | 'red';
  const a = animation(
    'blatt-colors',
    'Color order: bait, dodge, collect',
    'Sixteen small puddles alternate violet and red, almost touching. Everyone baits a line through the narrow gap between two puddles, sidesteps the locked attack, and collects the announced color before the arena-wide hit. Puddle positions are illustrative.',
    TARGETS,
    { options: [{ id: 'order', label: 'Spoken order', choices: [{ id: 'violet', label: 'Violet → red' }, { id: 'red', label: 'Red → violet' }] }] },
  );
  const perOrder = (build: (order: string) => Omit<AnimCase, 'when'>): AnimCase[] => ['violet', 'red'].map(order => ({ when: { order }, ...build(order) }));
  /** The color that protects against hit `round` (0 or 1) for a spoken order. */
  const chosen = (order: string, round: number): Tone => ((order === 'violet') === (round === 0) ? 'dark' : 'red');

  // Sixteen small puddles alternate violet and red around a ring, nearly touching; lanes run through the narrow gaps.
  const COUNT = 16, STEP = 360 / COUNT, RING = 60, R = 10;
  const puddleColor = (k: number): Tone => (k % 2 === 0 ? 'dark' : 'red');
  const puddleSpots = Array.from({ length: COUNT }, (_, k) => polar(k * STEP, RING));
  const disks = (colors: Tone[]): AnimEffect[] => puddleSpots.flatMap((p, k) => (colors.includes(puddleColor(k)) ? [puddle(p, R, puddleColor(k))] : []));
  /** Before the first hit both colors are down; before the second only its color is left. */
  const disksFor = (order: string, round: number) => disks(round === 0 ? ['dark', 'red'] : [chosen(order, round)]);
  // Each player baits in their own gap; these ten gaps reach every puddle of both colors.
  const GAPS = [0, 1, 3, 4, 6, 8, 9, 11, 12, 14];
  const bait = GAPS.map(g => polar(g * STEP + STEP / 2, RING));
  /** Sideways from the gap toward whichever neighbouring puddle has the called color, `deg` degrees off the lane (negative is away). */
  const into = (i: number, color: Tone, deg: number, r = RING) => {
    const g = GAPS[i], toward = puddleColor(g) === color ? -1 : 1;
    return polar(g * STEP + STEP / 2 + toward * deg, r);
  };
  /**
   * Dodge off the lane without touching a puddle. First round the ring is full, so step inward off it, angled toward the called color.
   * Second round the other color is gone, so step sideways along the ring into the space it left.
   */
  const dodge = (i: number, color: Tone, round: number) => (round === 0 ? into(i, color, 6, RING - 16) : into(i, color, -5));

  add(a, {
    label: 'Listen',
    caption: 'Read the spoken colors in order. Each player stands in their own narrow gap between a violet and a red puddle.',
    actors: { boss: ORIGIN, ...positions(bait), ...locked(bait) },
    effects: disks(['dark', 'red']),
    cases: [
      { when: { order: 'violet' }, caption: '“Violet death crashes down, burning red”: violet first, red second.' },
      { when: { order: 'red' }, caption: '“Red blood bursts forth, and violet chaos writhes!”: red first, violet second.' },
    ],
  });
  for (let i = 0; i < 2; i++) {
    add(a, {
      label: 'Bait lines between puddles',
      caption: 'Stand right in the small gap between two puddles so your line runs between them. These lanes lock before you dodge.',
      actors: Object.fromEntries(bait.map((p, j) => [`p${j + 1}`, { ...p, color: null }])),
      cases: perOrder(order => ({ effects: [...disksFor(order, i), ...lanes(bait, 2.5)] })),
    });
    add(a, {
      label: 'Dodge the line attacks',
      caption: i === 0
        ? 'The puddles leave no room to sidestep, so step inward off the ring, angled toward the called color, as small red projectiles travel from Blatt through the gaps. Do not touch a puddle yet.'
        : 'The first color is gone, so there is room: sidestep along the ring into the empty space, away from the remaining puddle, as the projectiles travel through the gaps.',
      moveMs: 650,
      effects: strikes(),
      cases: perOrder(order => ({ actors: positions(PLAYERS.map((_, j) => dodge(j, chosen(order, i), i))), effects: disksFor(order, i) })),
    });
    add(a, {
      label: `Take color ${i + 1}`,
      caption: 'Move into the announced puddle color before the arena-wide attack. Every puddle is taken; two of each color are shared by neighbours.',
      moveMs: 600,
      cases: perOrder(order => ({
        actors: Object.fromEntries(PLAYERS.map((p, j) => [p.id, { ...into(j, chosen(order, i), 8), color: chosen(order, i) }])),
        effects: disksFor(order, i),
      })),
    });
    add(a, {
      label: 'Arena-wide color attack',
      caption: 'Blatt’s attack flashes across the arena in the announced color. The matching buff protects every player.',
      moveMs: 0,
      holdMs: 1000,
      cases: perOrder(order => ({
        effects: [
          flash(chosen(order, i)),
          { kind: 'ring', at: ORIGIN, r: 100, durMs: 700, ...(chosen(order, i) === 'dark' ? { tone: 'purple' as const } : {}) },
          ...disks(i === 0 ? [chosen(order, 1)] : []),
        ],
      })),
    });
  }
  return a;
}

function slimes(): MechanicAnimation {
  const bearings = [45, 135, 225, 315];
  const spots = bearings.map(d => polar(d, 58));
  // Pairs 1–2 NE, 3–4 SE, 5–6 SW, 7–8 NW; player 9 joins SE and player 10 joins SW.
  const group = (i: number) => (i < 8 ? Math.floor(i / 2) : i === 8 ? 1 : 2);
  const survives = (i: number) => group(i) === 1 || group(i) === 2;
  const a = animation(
    'blatt-slimes',
    'Slimes: dodge lines, block heals, kill late',
    'Thin blue circles show each group’s confinement area; filled blue barriers protect against the final attack. Players 9 and 10 join the southern slimes. In this example, both southern groups survive, the northeast pair kills too early, and the northwest pair fails to kill its slime.',
    [...spots.map((_, i): AnimActor => ({ id: `s${i}`, kind: 'add', label: 'S' })), ...TARGETS],
  );
  /** Players 9 and 10, beside the SE and SW slimes. */
  const extras = (spot: (s: number) => Point) => [spot(1), spot(2)];
  const third = (spot: number, deg: number, r: number) => polar(bearings[spot] + deg, r);
  const bait = [...bearings.flatMap(d => [polar(d - 20, 60), polar(d + 20, 60)]), ...extras(s => third(s, -14, 46))];
  const dodge = [...bearings.flatMap(d => [polar(d - 9, 70), polar(d + 9, 70)]), ...extras(s => third(s, -4, 42))];
  /** The pair swaps who stands in front between the two heals. */
  const intercept = (round: number) => [...bearings.flatMap(d => [polar(d, round === 0 ? 40 : 54), polar(d, round === 0 ? 54 : 40)]), ...extras(s => third(s, 10, 46))];
  const huddle = [...spots.flatMap(p => [pt(p.x - 8, p.y), pt(p.x + 8, p.y)]), ...extras(s => pt(spots[s].x, spots[s].y + 8))];

  const bounds = spots.map(p => puddle(p, 28, 'boundary'));
  const tethers = (earlyDead = false): AnimEffect[] => PLAYERS.flatMap((p, i) => (earlyDead && i < 2 ? [] : [{ kind: 'lane', from: p.id, to: `s${group(i)}`, width: 1 }]));
  /** After round 1 the northeast slime is dead, its tethers gone and its early barrier up. */
  const layers = (round: number): AnimEffect[] => [...bounds, ...tethers(round > 0), ...(round > 0 ? [puddle(spots[0], 28, 'blue')] : [])];
  const heals = (round: number): AnimEffect[] => spots.flatMap((_, j): AnimEffect[] =>
    round > 0 && j === 0 ? [] : [{ kind: 'line', from: 'boss', to: `s${j}`, interceptedBy: `p${j * 2 + (round === 0 ? 1 : 2)}`, tone: 'green', projectile: true, castMs: 3000 }]);
  const barriers = [1, 2].map(i => puddle(spots[i], 28, 'blue'));

  add(a, {
    label: 'Four confined groups',
    caption: 'At about 40%, Blatt becomes untargetable. Two or three players approach each slime and stay inside its blue circle.',
    actors: { boss: ORIGIN, ...positions(bait), ...locked(bait), ...Object.fromEntries(spots.map((p, i) => [`s${i}`, p])) },
    effects: [...bounds, ...tethers()],
  });
  for (let i = 0; i < 2; i++) {
    add(a, {
      label: `Red ${i + 1}: bait lines`,
      caption: 'Bait the red line attacks to either side of your slime while remaining inside your blue circle.',
      actors: positions(bait),
      effects: [...layers(i), ...lanes(bait)],
    });
    add(a, {
      label: `Red ${i + 1}: dodge`,
      caption: 'Move off the locked lanes. Small red projectiles travel from Blatt and miss both players and slimes.',
      moveMs: 650,
      actors: positions(dodge),
      effects: [...layers(i), ...strikes()],
    });
    add(a, {
      label: `Green ${i + 1}: intercept`,
      caption: 'The green heal always targets the slime. Players can help by stepping onto the boss-to-slime line; the first player in its path intercepts the projectile. The pair swaps who stands in front for the second heal.',
      actors: positions(intercept(i)),
      effects: [...layers(i), ...heals(i)],
    });
    if (i === 0) {
      add(a, {
        label: 'Mistake: northeast kills early',
        caption: 'Players 1 and 2 kill their slime too early. Its blue barrier appears now, before the lethal attack.',
        actors: { s0: { dead: true } },
        effects: [...bounds, ...tethers(true), puddle(spots[0], 28, 'blue')],
      });
    }
  }
  add(a, { label: 'Early barrier expires', caption: 'The northeast barrier expires before the final attack. Players 1 and 2 have no protection.', effects: bounds });
  add(a, {
    label: 'Final lethal attack charges',
    caption: 'Blatt prepares the lethal arena-wide attack. Now finish your slime to create a fresh blue barrier.',
    effects: [...bounds, { kind: 'ring', at: ORIGIN, r: 20, durMs: 1000 }],
  });
  add(a, {
    label: 'Two groups kill on time',
    caption: 'Southeast players 3, 4 and 9 and southwest players 5, 6 and 10 kill on time and shelter in fresh blue barriers. Northwest players 7–8 fail to kill their slime, so no barrier appears there.',
    actors: { ...positions(huddle), s1: { dead: true }, s2: { dead: true } },
    effects: [...bounds, ...barriers],
  });
  add(a, {
    label: 'Lethal attack lands',
    caption: 'Blatt’s attack flashes across the arena. The two southern groups survive inside their blue barriers; both northern pairs die without protection.',
    moveMs: 0,
    holdMs: 1500,
    actors: Object.fromEntries(PLAYERS.map((p, i) => [p.id, { dead: !survives(i), invuln: survives(i) }])),
    effects: [flash(), { kind: 'ring', at: ORIGIN, r: 100, durMs: 700 }, ...bounds, ...barriers],
  });
  add(a, {
    label: 'Two groups live, two pairs die',
    caption: 'Northeast died after killing too early; northwest died because its slime was still alive. Southeast and southwest survived by killing at the final cast.',
    effects: [...bounds, ...barriers],
  });
  return a;
}

function stacks(): MechanicAnimation {
  const a = animation(
    'bargott-stacks',
    'Jump ring, edge puddles, three stacks',
    'Bargott faces north for the stack example. Stack positions follow his facing, not fixed arena directions. Circle sizes and timings are schematic.',
    [],
    SQUARE,
  );
  // Everyone baits three puddles against the wall, sliding `STEP` along it between drops.
  // Clockwise from the north wall: 1–2 north, 3–5 east, 6–7 south, 8–10 west. The north and south centres stay clear.
  const R = 10.4, W = WALL - R, STEP = 25.6;
  const walls: ((c: number, j: number) => Point)[] = [
    (c, j) => pt(c + (j - 1) * STEP, -W), // north, west to east
    (c, j) => pt(W, c + (j - 1) * STEP), // east, north to south
    (c, j) => pt(c - (j - 1) * STEP, W), // south, east to west
    (c, j) => pt(-W, c - (j - 1) * STEP), // west, south to north
  ];
  /** [wall, centre along it] per player. */
  const assignments: [number, number][] = [[0, -80], [0, 80], [1, -89.6], [1, 0], [1, 89.6], [2, 80], [2, -80], [3, 89.6], [3, 0], [3, -89.6]];
  const drop = (i: number, j: number) => walls[assignments[i][0]](assignments[i][1], j);
  const edge = PLAYERS.flatMap((_, i) => [0, 1, 2].map(j => drop(i, j)));
  const placed = edge.map(p => puddle(p, R, 'dark'));
  /** Bargott traps player 1, then the three stacks go northeast, northwest and north of him. */
  const trapped = pt(32, 24);
  const circles = [pt(trapped.x + 28.8, trapped.y - 32), pt(trapped.x - 16, trapped.y - 43.2), pt(trapped.x, trapped.y - 40)];
  const stacked = (p: Point) => positions(PLAYERS.map((_, j) => (j === 0 ? trapped : pt(p.x + (((j - 1) % 3) - 1) * 9.6, p.y + (Math.floor((j - 1) / 3) - 1) * 9.6))));

  add(a, {
    label: 'Jump the ring',
    caption: 'Bargott jumps to center. Jump over the slow yellow expanding ring; old purple puddles still occupy the edge.',
    holdMs: 3700,
    actors: { boss: ORIGIN, ...spread(72) },
    effects: [...placed, { kind: 'ring', at: ORIGIN, r: 160, durMs: 3500, tone: 'yellow' }],
  });
  add(a, {
    label: 'Old puddles explode',
    caption: 'Wait for the old purple puddles to explode before moving to the edge.',
    effects: edge.map((p): AnimEffect => ({ kind: 'puddle', at: p, r: 15.2, tone: 'dark', pulse: true })),
  });
  for (let j = 0; j < 3; j++) {
    add(a, {
      label: `Drop ${j + 1}`,
      caption: j === 0 ? 'Every player is targeted three times. Stand right against the wall to drop the first puddle. Leave direct north and south clear.' : `Slide along the wall and drop puddle ${j + 1}.`,
      moveMs: j === 0 ? 1000 : 500,
      actors: positions(PLAYERS.map((_, i) => drop(i, j))),
      effects: PLAYERS.flatMap((_, i) => Array.from({ length: j + 1 }, (_, k) => puddle(drop(i, k), R, 'bait'))),
    });
  }
  add(a, { label: 'Regroup', caption: 'The new puddles stay on the wall until the next jump ring. Move back toward the middle.', actors: { ...spread(64), p1: trapped }, effects: placed });
  add(a, { label: 'Roll and trap', caption: 'Bargott rolls to a random player (here player 1) and traps them. Prepare for three shared hits.', actors: { boss: { ...trapped, facing: 0 } }, effects: placed });
  const stackSteps = [
    ['1: northeast', 'Stack northeast, close to Bargott.'],
    ['2: northwest', 'Move together to northwest, slightly farther north.'],
    ['3: north', 'Move together to north. This circle overlaps the previous northwest circle.'],
  ];
  circles.forEach((p, i) => add(a, {
    label: stackSteps[i][0],
    caption: stackSteps[i][1],
    actors: stacked(p),
    effects: [...placed, puddle(p, 27.2), ...(i === 2 ? [puddle(circles[1], 27.2, 'bait')] : [])],
  }));
  return a;
}

function limitCut(): MechanicAnimation {
  /** Numbered spots from the reference diagram: 1 SW, 2 NW, 3 center, 4 S, 5 E, 6 N, 7 NE, 8 SE. */
  const spots = [pt(-128, 128), pt(-128, -128), ORIGIN, pt(0, 128), pt(128, 0), pt(0, -128), pt(128, -128), pt(128, 128)];
  // Players 9 and 10 are not numbered; they wait well away from every roll path.
  const idle = [pt(-40, 120), pt(96, 104)];
  // Bombs lie on the reference route: cardinals at r=128; intercardinals at r≈90.5.
  const bombs = [pt(-64, 64), pt(-128, 0), pt(-64, -64), pt(0, 128), pt(64, 64), pt(64, -64), pt(0, -128), pt(128, 0)];
  /** Which bombs each roll breaks. Roll 7 breaks none; it sets up the line for roll 8. */
  const breaks = [[0], [1], [2], [3], [4], [5, 6], [], [7]];
  const a = animation(
    'bargott-limit-cut',
    'Numbered rolls: one example route',
    'Gold overhead numbers show the roll order. Player positions follow the supplied diagram; players 9 and 10 have no number and wait off the roll paths. Bombs use one illustrative diamond layout: outer cardinals and inner intercardinals. Exact positions vary; align each roll through its bomb.',
    bombs.map((_, i) => bomb(`b${i}`)),
    SQUARE,
  );
  add(a, {
    label: 'Take numbered spots',
    caption: '1 SW, 2 NW, 3 center, 4 S, 5 E, 6 N, 7 NE, 8 SE. Players 9 and 10 stay clear of the paths. Bargott starts in the middle.',
    actors: {
      boss: ORIGIN,
      ...positions([...spots, ...idle]),
      ...Object.fromEntries(spots.map((p, i) => [`p${i + 1}`, { ...p, marker: i + 1 }])),
      ...Object.fromEntries(bombs.map((p, i) => [`b${i}`, p])),
    },
  });
  spots.forEach((p, i) => {
    const note = i === 5 ? ' This path breaks the inner northeast and outer north bombs.' : i === 6 ? ' This roll repositions him for the final east bomb.' : '';
    add(a, { label: `Aim ${i + 1}`, caption: `Player ${i + 1} holds the bait position. Check the roll path before Bargott moves.`, effects: [{ kind: 'arrow', from: 'boss', to: p }] });
    add(a, {
      label: `Roll ${i + 1}`,
      caption: `Bargott rolls to player ${i + 1}.${note}`,
      moveMs: 1000,
      actors: { boss: { ...p, facing: bearingTo(i ? spots[i - 1] : ORIGIN, p) }, [`p${i + 1}`]: { marker: null }, ...Object.fromEntries(breaks[i].map(j => [`b${j}`, { dead: true }])) },
    });
  });
  add(a, { label: 'Bombs cleared', caption: 'Aim to destroy every bomb. Event only: missing one or two is survivable.' });
  return a;
}

function throwing(): MechanicAnimation {
  const spots = [pt(-104, 104), pt(-32, 104), pt(40, 104), pt(104, 104), pt(-104, 8), pt(-40, 8), pt(40, 8), pt(104, 8), pt(-96, -72), pt(96, -72)];
  /** Bargott waits just past the north wall. */
  const north = pt(0, -WALL - 4.8);
  /** A carried bomb sits beside its player's shoulder. */
  const carry = (p: Point) => pt(p.x + 7.2, p.y - 9.6);
  const line = PLAYERS.map((_, i) => pt(-115.2 + i * 25.6, -115.2));
  const group = (from: number) => [0, 1, 2, 3].map(k => from + k);
  const a = animation(
    'bargott-throwing',
    'One-time phase: throw eight bombs north',
    'Ten bombs in illustrative positions. Everyone picks one up with interact and carries it north; eight throws finish the mechanic, so two players keep a spare. This mechanic happens once.',
    spots.map((_, i) => bomb(`b${i}`)),
    SQUARE,
  );
  add(a, {
    label: 'Fighting in the middle',
    caption: 'The party is spread around Bargott in the middle of the arena.',
    actors: { boss: ORIGIN, ...spread(56), ...Object.fromEntries(spots.map((p, i) => [`b${i}`, { ...p, hidden: true }])) },
  });
  add(a, {
    label: 'Bargott leaps north',
    caption: 'Bargott leaves the arena and jumps north. Ten bombs spawn around the arena.',
    moveMs: 900,
    actors: { boss: north, ...Object.fromEntries(spots.map((_, i) => [`b${i}`, { hidden: false }])) },
  });
  add(a, {
    label: 'Teleported north',
    caption: 'Everyone is teleported to the north end of the arena, away from the bombs.',
    moveMs: 0,
    holdMs: 1000,
    actors: cluster(pt(0, -112)),
  });
  add(a, {
    label: 'Walk to a bomb',
    caption: 'Each player walks back south to a bomb and presses interact to pick it up.',
    moveMs: 1800,
    actors: { ...positions(spots), ...Object.fromEntries(spots.map((p, i) => [`b${i}`, carry(p)])) },
  });
  add(a, {
    label: 'Carry north',
    caption: 'Everyone carries their bomb north toward Bargott.',
    actors: { ...positions(line), ...Object.fromEntries(line.map((p, i) => [`b${i}`, carry(p)])) },
  });
  [0, 4].forEach((from, g) => add(a, {
    label: `${from + 4}/8 hits`,
    caption: g === 0 ? 'Players 1–4 press interact again and throw together. Each hit takes a chunk of Bargott’s HP bar.' : 'Players 5–8 throw the next four at the same time. Eight hits finish the mechanic.',
    moveMs: 600,
    holdMs: 600,
    cast: { label: 'Hits left', fromS: 8 - from, toS: 4 - from, totalS: 8, under: 'boss', unit: 'hits' },
    actors: Object.fromEntries(group(from).map(i => [`b${i}`, { ...north, dead: true, hidden: true }])),
    effects: group(from).map((i): AnimEffect => ({ kind: 'shot', from: `p${i + 1}`, to: 'boss' })),
  }));
  add(a, {
    label: 'Bargott returns',
    caption: 'With eight hits landed, the mechanic resolves and Bargott jumps back to the middle of the arena. Leftover bombs are cleared and the party groups up north of center.',
    moveMs: 1000,
    actors: { boss: ORIGIN, ...cluster(pt(0, -64)), b8: { hidden: true }, b9: { hidden: true } },
  });
  return a;
}

saveAnimations('aion-2/bargott', boulders(), orbs(), colors(), slimes(), stacks(), limitCut(), throwing());
console.log('wrote the Bargott event raid animations');
