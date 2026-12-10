/** Example layouts, not measured arena coordinates. Regenerate with bun scripts/gen-bargott.ts. */
import type { ActorState, AnimActor, AnimEffect, MechanicAnimation, PlayerColor, Point, PuddleEffect } from '../src/types';
import { boss, pt, polar, bearingTo, saveAnimations } from './lib/anim';

const players: AnimActor[] = Array.from({ length: 8 }, (_, i) => ({ id: `p${i + 1}`, kind: 'player', label: `${i + 1}`, role: i === 0 ? 'tank' : i === 1 ? 'healer' : 'dps' }));
const positions = (spots: Point[]): Record<string, ActorState> => Object.fromEntries(spots.map((p, i) => [`p${i + 1}`, p]));
const spread = (r = 55) => positions(players.map((_, i) => polar(i * 45, r)));
const cluster = (at: Point) => positions(players.map((_, i) => pt(at.x + (i % 4 - 1.5) * 6, at.y + (Math.floor(i / 4) - .5) * 7)));
const puddle = (at: Point | string, r = 10, tone?: PuddleEffect['tone']): AnimEffect => ({ kind: 'puddle', at, r, ...(tone ? { tone } : {}), steady: true });
const flash = (tone: 'dark' | 'red' = 'red'): AnimEffect => ({ kind: 'puddle', at: pt(0, 0), r: 100, tone, pulse: true });
const targets: AnimActor[] = players.map((_, i) => ({ id: `target${i}`, kind: 'orb', label: 'Locked attack position' }));
const locked = (spots: Point[]) => Object.fromEntries(spots.map((p, i) => [`target${i}`, { ...p, hidden: true }]));
const strikes = (): AnimEffect[] => players.map((_, i) => ({ kind: 'line', from: 'boss', to: `target${i}`, extend: true, castMs: 3000, result: 'miss', projectile: true }));
const base = (id: string, title: string, caption: string, extra: AnimActor[] = []): MechanicAnimation => ({ id, title, caption, actors: [boss('Boss'), ...players, ...extra], stops: [] });
const obj = (id: string, label: string): AnimActor => ({ id, kind: 'add', label });

function boulders(): MechanicAnimation {
  const rocks = [pt(-65, -48), pt(-74, -12), pt(69, 28), pt(44, 65), pt(-30, 12), pt(24, -30)];
  const bait = rocks.slice(0, 4).map(p => pt(p.x * .78, p.y * .78));
  const a = base('klawfly-boulders', 'Boulders: destroy four, preserve cover', 'Example RNG layout: two outer pairs and two separated inner boulders. Gold overhead numbers mark the four baiters; the numbers inside tokens identify players.', rocks.map((_, i) => ({ id: `b${i}`, kind: 'boulder', label: 'Boulder' })));
  a.stops.push({ id: 'spawn', label: 'Marked players ready', caption: 'Marked players 1–4 pre-position beside the outer boulders. Everyone else stays clear of the jumps.', actors: { boss: { ...pt(0, -58), facing: 180 }, ...positions([...bait, pt(-10, 42), pt(6, 44), pt(-9, 59), pt(8, 61)]), ...Object.fromEntries(bait.map((p, i) => [`p${i + 1}`, { ...p, marker: i + 1 }])), ...Object.fromEntries(rocks.map((p, i) => [`b${i}`, p])) } });
  rocks.slice(0, 4).forEach((p, i) => {
    a.stops.push({ id: `bait-${i}`, label: `Bait ${i + 1}`, caption: `Overhead marker ${i + 1} is next. Hold beside the chosen outer boulder.`, effects: [{ kind: 'arrow', from: 'boss', to: `p${i + 1}` }] });
    a.stops.push({ id: `jump-${i}`, label: `Jump ${i + 1}`, caption: `Klawfly jumps to baiter ${i + 1} and breaks the boulder.`, moveMs: 900, actors: { boss: bait[i], [`b${i}`]: { dead: true }, [`p${i + 1}`]: { marker: null } }, effects: [puddle(p, 20)] });
  });
  a.stops.push({ id: 'center', label: 'Klawfly returns to center', caption: 'After the fourth jump, Klawfly jumps back to the middle before charging the lethal attack.', actors: { boss: pt(0, 0) }, moveMs: 900 });
  const shelter = cluster(pt(-66, 26));
  a.stops.push({ id: 'cover', label: 'Hide behind the boulder', caption: 'Players 1–7 hide behind the inner boulder, with it between them and Klawfly. Player 8 stays exposed as a failure example.', actors: { ...shelter, p8: pt(40, 48) } });
  a.stops.push({ id: 'hit', label: 'Lethal attack breaks the boulders', caption: 'The final hit breaks both remaining boulders. Players 1–7 survive behind cover; exposed player 8 dies.', moveMs: 0, holdMs: 1500, actors: { b4: { dead: true }, b5: { dead: true }, p8: { dead: true } }, effects: [flash()] });
  a.stops.push({ id: 'result', label: 'Cover saves the party', caption: 'Both remaining boulders are broken. The seven sheltered players survived; player 8 died outside cover.' });
  return a;
}

function orbs(): MechanicAnimation {
  const orbPoint = (degrees: number, radius: number) => polar(180 + degrees, radius);
  const orbs: AnimActor[] = players.map((_, i) => ({ id: `o${i}`, kind: 'orb', label: `Orb ${i + 1}` }));
  const a = base('klawfly-orbs', 'Eight orbs: wait for purple', 'Assign 1–8 clockwise from the boss’s facing (south in this example). Purple is safe; orange deals high party damage. Orb speed and travel distances are schematic.', orbs);
  a.options = [{ id: 'collection', label: 'Collection', choices: [{ id: 'safe', label: 'Wait for purple' }, { id: 'shortcut', label: 'Event: player 2 takes orange' }] }];
  const tracking = (first: number, r: number) => positions(players.map((_, i) => i < first ? orbPoint(i * 45, Math.max(20, r - 18)) : orbPoint(i * 45 + 14, r + 12)));
  a.stops.push({ id: 'spawn', label: 'Orbs spawn', caption: 'At 50%, eight orbs emerge from the boss. Stay beside your orb’s lane and move outward with it; do not stand in its path before your turn.', actors: { boss: { ...pt(0, 0), facing: 180 }, ...tracking(0, 12), ...Object.fromEntries(orbs.map((o, i) => [o.id, { ...orbPoint(i * 45, 12), color: 'dark' }])) } });
  const remaining = (first: number, radius: number, color: PlayerColor) => Object.fromEntries(orbs.slice(first).map((o, j) => [o.id, { ...orbPoint((first + j) * 45, radius), color }]));
  for (let i = 0; i < 8; i++) {
    const radius = 20 + i * 8;
    if (i === 1) a.stops.push({ id: 'shortcut', label: '2 takes orange', when: { collection: 'shortcut' }, caption: 'Event only: player 2 immediately steps into orange. The party takes high damage. Everyone else keeps moving beside the remaining orbs and waits for purple.', moveMs: 200, actors: { ...tracking(2, 22), p2: orbPoint(45, 22), o1: { ...orbPoint(45, 22), dead: true }, ...remaining(2, 22, 'orange') }, effects: [flash()] });
    a.stops.push({ id: `collect-${i}`, label: `${i + 1}: intercept purple`, ...(i === 1 ? { when: { collection: 'safe' } } : {}), caption: `Player ${i + 1} steps sideways into their purple orb. The other players continue moving outward beside their own lanes.`, moveMs: 650, actors: { ...tracking(i, radius), [`p${i + 1}`]: orbPoint(i * 45, radius), [`o${i}`]: { ...orbPoint(i * 45, radius), dead: true }, ...remaining(i + 1, radius, 'orange') } });
    if (i < 7) a.stops.push({ id: `wait-${i}`, label: 'Track orange orbs', ...(i === 0 ? { when: { collection: 'safe' } } : {}), caption: 'Keep moving outward beside the orange orbs. Watch their color; only step into your lane when it is your turn and the orb is purple.', moveMs: 2000, holdMs: 0, actors: { ...tracking(i + 1, radius + 4), ...remaining(i + 1, radius + 4, 'orange') } });
    if (i < 7) a.stops.push({ id: `purple-${i}`, label: 'Purple again', ...(i === 0 ? { when: { collection: 'safe' } } : {}), caption: 'The remaining orbs are safe to collect again.', moveMs: 0, holdMs: 200, actors: remaining(i + 1, radius + 4, 'dark') });
  }
  a.stops.push({ id: 'clear', label: 'All collected', caption: 'All eight orbs are collected before reaching the edge.' });
  return a;
}

function colors(): MechanicAnimation {
  const a = base('blatt-colors', 'Color order: bait, dodge, collect', 'All eight players bait lines between their puddles, dodge the locked attacks, and collect the announced color before the arena-wide hit. Puddle positions are illustrative.', targets);
  a.options = [{ id: 'order', label: 'Spoken order', choices: [{ id: 'violet', label: 'Violet → red' }, { id: 'red', label: 'Red → violet' }] }];
  // Eight evenly spaced violet puddles; red puddles halfway between them.
  const colorAngle = (i: number, color: 'dark' | 'red') => i * 45 + (color === 'dark' ? 0 : 22.5);
  const bait = players.map((_, i) => polar(i * 45 + 11.25, 40));
  const spots = (color: 'dark' | 'red') => players.map((_, i) => polar(colorAngle(i, color), 60));
  const disks = (colors: ('dark' | 'red')[]): AnimEffect[] => colors.flatMap(color => spots(color).map(p => puddle(p, 10, color)));
  const chosen = (order: string, round: number): 'dark' | 'red' => (order === 'violet') === (round === 0) ? 'dark' : 'red';
  a.stops.push({ id: 'listen', label: 'Listen', caption: 'Read the spoken colors in order. Each player has red and violet puddles beside their bait lane.', actors: { boss: pt(0, 0), ...positions(bait), ...locked(bait) }, effects: disks(['dark', 'red']), cases: [{ when: { order: 'violet' }, caption: '“Violet death crashes down, burning red”: violet first, red second.' }, { when: { order: 'red' }, caption: '“Red blood bursts forth, and violet chaos writhes!”: red first, violet second.' }] });
  for (let i = 0; i < 2; i++) {
    a.stops.push({ id: `bait-${i}`, label: 'Bait lines between puddles', caption: 'Everyone baits a line away from the puddles. These lanes lock before you dodge.', actors: Object.fromEntries(bait.map((p, j) => [`p${j + 1}`, { ...p, color: null }])), cases: ['violet', 'red'].map(order => ({ when: { order }, effects: [...disks(i === 0 ? ['dark', 'red'] : [chosen(order, i)]), ...bait.map((p): AnimEffect => ({ kind: 'lane', from: 'boss', to: p, width: 6, extend: true }))] })) });
    a.stops.push({ id: `dodge-${i}`, label: 'Dodge the line attacks', caption: 'Step sideways as small red oval projectiles travel from Blatt along the locked lanes. They miss the players and the puddles.', moveMs: 650, effects: strikes(), cases: ['violet', 'red'].map(order => ({ when: { order }, actors: positions(players.map((_, j) => polar(colorAngle(j, chosen(order, i)), 42))), effects: disks(i === 0 ? ['dark', 'red'] : [chosen(order, i)]) })) });
    a.stops.push({ id: `take-${i}`, label: `Take color ${i + 1}`, caption: 'Move into the announced puddle color before the arena-wide attack.', moveMs: 600, cases: ['violet', 'red'].map(order => ({ when: { order }, actors: Object.fromEntries(spots(chosen(order, i)).map((p, j) => [`p${j + 1}`, { ...p, color: chosen(order, i) }])), effects: disks(i === 0 ? ['dark', 'red'] : [chosen(order, i)]) })) });
    a.stops.push({ id: `hit-${i}`, label: 'Arena-wide color attack', caption: 'Blatt’s attack flashes across the arena in the announced color. The matching buff protects every player.', moveMs: 0, holdMs: 1000, cases: ['violet', 'red'].map(order => ({ when: { order }, effects: [flash(chosen(order, i)), { kind: 'ring', at: pt(0, 0), r: 100, durMs: 700, ...(chosen(order, i) === 'dark' ? { tone: 'purple' as const } : {}) }, ...disks(i === 0 ? [chosen(order, 1)] : [])] })) });
  }
  return a;
}

function slimes(): MechanicAnimation {
  const bearings = [45, 135, 225, 315];
  const spots = bearings.map(d => polar(d, 58));
  const a = base('blatt-slimes', 'Slimes: dodge lines, block heals, kill late', 'Thin blue circles show each pair’s confinement area; filled blue barriers protect against the final attack. In this example, the two southern pairs survive, the northeast pair kills too early, and the northwest pair fails to kill its slime.', [...spots.map((_, i) => obj(`s${i}`, 'S')), ...targets]);
  const bait = bearings.flatMap(d => [polar(d - 20, 60), polar(d + 20, 60)]);
  const dodge = bearings.flatMap(d => [polar(d - 9, 70), polar(d + 9, 70)]);
  const intercept = (round: number) => bearings.flatMap(d => [polar(d, round === 0 ? 40 : 54), polar(d, round === 0 ? 54 : 40)]);
  const bounds = spots.map(p => puddle(p, 28, 'boundary'));
  const tethers = (earlyDead = false): AnimEffect[] => players.flatMap((p, i) => earlyDead && i < 2 ? [] : [{ kind: 'lane', from: p.id, to: `s${Math.floor(i / 2)}`, width: 1 }]);
  const layers = (round: number): AnimEffect[] => [...bounds, ...tethers(round > 0), ...(round > 0 ? [puddle(spots[0], 28, 'blue')] : [])];
  a.stops.push({ id: 'pairs', label: 'Four confined pairs', caption: 'At about 40%, Blatt becomes untargetable. Two players approach each slime and stay inside its blue circle.', actors: { boss: pt(0, 0), ...positions(bait), ...locked(bait), ...Object.fromEntries(spots.map((p, i) => [`s${i}`, p])) }, effects: [...bounds, ...tethers()] });
  for (let i = 0; i < 2; i++) {
    a.stops.push({ id: `red-${i}`, label: `Red ${i + 1}: bait lines`, caption: 'Bait the red line attacks to either side of your slime while remaining inside your blue circle.', actors: positions(bait), effects: [...layers(i), ...bait.map((p): AnimEffect => ({ kind: 'lane', from: 'boss', to: p, width: 6, extend: true }))] });
    a.stops.push({ id: `dodge-${i}`, label: `Red ${i + 1}: dodge`, caption: 'Move off the locked lanes. Small red oval projectiles travel from Blatt and miss both players and slimes.', actors: positions(dodge), moveMs: 650, effects: [...layers(i), ...strikes()] });
    a.stops.push({ id: `green-${i}`, label: `Green ${i + 1}: intercept`, caption: 'The green heal always targets the slime. Both players can help by stepping onto the boss-to-slime line; the first player in its path intercepts the projectile. The pair swaps who stands in front for the second heal.', actors: positions(intercept(i)), effects: [...layers(i), ...spots.flatMap((_, j): AnimEffect[] => i > 0 && j === 0 ? [] : [{ kind: 'line', from: 'boss', to: `s${j}`, interceptedBy: `p${j * 2 + (i === 0 ? 1 : 2)}`, tone: 'green', projectile: true, castMs: 3000 }])] });
    if (i === 0) a.stops.push({ id: 'early', label: 'Mistake: northeast kills early', caption: 'Players 1 and 2 kill their slime too early. Its blue barrier appears now, before the lethal attack.', actors: { s0: { dead: true } }, effects: [...bounds, ...tethers(true), puddle(spots[0], 28, 'blue')] });
  }
  a.stops.push({ id: 'expired', label: 'Early barrier expires', caption: 'The northeast barrier expires before the final attack. Players 1 and 2 have no protection.', effects: bounds });
  a.stops.push({ id: 'cast', label: 'Final lethal attack charges', caption: 'Blatt prepares the lethal arena-wide attack. Now finish your slime to create a fresh blue barrier.', effects: [...bounds, { kind: 'ring', at: pt(0, 0), r: 20, durMs: 1000 }] });
  const barriers = [1, 2].map(i => puddle(spots[i], 28, 'blue'));
  a.stops.push({ id: 'kill', label: 'Two pairs kill on time', caption: 'Southeast players 3–4 and southwest players 5–6 kill on time and shelter in fresh blue barriers. Northwest players 7–8 fail to kill their slime, so no barrier appears there.', actors: { ...positions(spots.flatMap(p => [pt(p.x - 8, p.y), pt(p.x + 8, p.y)])), s1: { dead: true }, s2: { dead: true } }, effects: [...bounds, ...barriers] });
  a.stops.push({ id: 'lethal', label: 'Lethal attack lands', caption: 'Blatt’s attack flashes across the arena. The two southern pairs survive inside their blue barriers; both northern pairs die without protection.', moveMs: 0, holdMs: 1500, actors: Object.fromEntries(players.map((p, i) => [p.id, { dead: i < 2 || i > 5, invuln: i >= 2 && i <= 5 }])), effects: [flash(), { kind: 'ring', at: pt(0, 0), r: 100, durMs: 700 }, ...bounds, ...barriers] });
  a.stops.push({ id: 'result', label: 'Two pairs live, two pairs die', caption: 'Northeast died after killing too early; northwest died because its slime was still alive. Southeast and southwest survived by killing at the final cast.', effects: [...bounds, ...barriers] });
  return a;
}

function stacks(): MechanicAnimation {
  const a = base('bargott-stacks', 'Jump ring, edge puddles, three stacks', 'Bargott faces north for the stack example. Stack positions follow his facing, not fixed arena directions. Circle sizes and timings are schematic.');
  a.grid = 5; a.gridLines = false;
  const edge = [-150, -125, -60, -35, 30, 55, 120, 145].map(d => polar(d, 88));
  const old = edge.map(p => puddle(p, 11));
  a.stops.push({ id: 'ring', label: 'Jump the ring', caption: 'Bargott jumps to center. Jump over the expanding ring; old puddles still occupy the edge.', actors: { boss: pt(0, 0), ...spread(45) }, effects: [...old, { kind: 'ring', at: pt(0, 0), r: 100, durMs: 1600 }], holdMs: 1800 });
  a.stops.push({ id: 'explode', label: 'Old puddles explode', caption: 'Wait for old puddles to explode before moving to the edge.', effects: edge.map(p => puddle(p, 15)) });
  a.stops.push({ id: 'bait', label: 'Bait new puddles', caption: 'Place new puddles near the edge. Leave direct north and south clear.', actors: positions(edge), effects: edge.map(p => puddle(p, 10, 'bait')) });
  a.stops.push({ id: 'roll', label: 'Roll and trap', caption: 'Bargott rolls to a random player and traps them. Prepare for three shared hits.', actors: { boss: { ...pt(20, 15), facing: 0 }, p1: pt(20, 15) }, effects: old });
  const circles = [pt(46, -13), pt(4, -17), pt(20, -10)];
  circles.forEach((p, i) => a.stops.push({ id: `stack-${i}`, label: ['1: northeast', '2: northwest', '3: north'][i], caption: ['Stack northeast, farther diagonally outward.', 'Move together to northwest, slightly farther north.', 'Move together to north. This circle overlaps the previous northwest circle.'][i], actors: positions(players.map((_, j) => j === 0 ? pt(20, 15) : pt(p.x + (j % 3 - 1) * 6, p.y + (Math.floor(j / 3) - 1) * 6))), effects: [...old, puddle(p, 17), ...(i === 2 ? [puddle(circles[1], 17, 'bait')] : [])] }));
  return a;
}

function chains(): MechanicAnimation {
  const bombs = [pt(-60, -45), pt(60, -45), pt(-60, 45), pt(60, 45)];
  const a = base('bargott-chains', 'Chains: clear bombs, avoid teammates', 'B tokens are breakable bombs. The purple disk is the later blinding bomb: leave it untouched. Four chained players are shown.', bombs.map((_, i) => obj(`b${i}`, 'B')));
  a.grid = 5; a.gridLines = false;
  const purple: AnimEffect = { kind: 'orb', at: pt(0, -65), color: 'dark' };
  const rings: AnimEffect[] = players.slice(0, 4).map(p => ({ kind: 'puddle', at: p.id, r: 13, tone: 'aura', steady: true }));
  a.stops.push({ id: 'marks', label: 'Four chains', caption: 'Spread the four knockback circles away from teammates. Do not knock anyone off the map.', actors: { boss: pt(0, 0), ...positions([...bombs.map(p => pt(p.x * .55, p.y * .55)), pt(-75, 0), pt(75, 0), pt(-22, 70), pt(22, 70)]), ...Object.fromEntries(bombs.map((p, i) => [`b${i}`, p])) }, effects: [...rings, purple] });
  a.stops.push({ id: 'clear', label: 'Touch ordinary bombs', caption: 'Each chained player takes a clear route to a bomb. Chains destroy it; the purple bomb is avoided.', actors: positions(bombs), effects: [...rings, purple] });
  a.stops.push({ id: 'broken', label: 'Bombs destroyed', caption: 'Ordinary bombs are broken. Leave the purple bomb alone or it will blind everyone.', actors: Object.fromEntries(bombs.map((_, i) => [`b${i}`, { dead: true }])), effects: [purple] });
  return a;
}

function gaze(): MechanicAnimation {
  const a = base('bargott-gaze', 'Blinding bomb: turn away', 'Facing arrows show character direction. Turn your character away from Bargott before the flash.');
  a.grid = 5; a.gridLines = false;
  a.stops.push({ id: 'tell', label: 'Listen for the flash', caption: '“With a flash, it will dazzle your eyes!” Bargott charges the purple bomb.', actors: { boss: pt(0, 0), ...Object.fromEntries(players.map((p, i) => [p.id, { ...polar(i * 45, 50), facing: (i * 45 + 180) % 360 }])) }, effects: [{ kind: 'orb', at: 'boss', color: 'dark' }] });
  a.stops.push({ id: 'away', label: 'Face away', caption: 'Turn away. His jump drops targeting; dashing away can help turn your character.', actors: Object.fromEntries(players.map((p, i) => [p.id, { ...polar(i * 45, 65), facing: i * 45 }])) });
  a.stops.push({ id: 'flash', label: 'Hold through flash', caption: 'Keep facing away until the flash resolves.', effects: [{ kind: 'burst', at: 'boss' }] });
  return a;
}

function limitCut(): MechanicAnimation {
  const spots = [pt(-80, 80), pt(-80, -80), pt(0, 0), pt(0, 80), pt(80, 0), pt(0, -80), pt(80, -80), pt(80, 80)];
  // Bombs lie on the reference route: cardinals at r=80; intercardinals at r≈57.
  const bombs = [pt(-40, 40), pt(-80, 0), pt(-40, -40), pt(0, 80), pt(40, 40), pt(40, -40), pt(0, -80), pt(80, 0)];
  const a = base('bargott-limit-cut', 'Numbered rolls: one example route', 'Player positions follow the supplied diagram. Bombs use one illustrative diamond layout: outer cardinals and inner intercardinals. Exact positions vary; align each roll through its bomb.', bombs.map((_, i) => obj(`b${i}`, 'B')));
  a.grid = 5;
  a.stops.push({ id: 'assign', label: 'Take numbered spots', caption: '1 SW, 2 NW, 3 center, 4 S, 5 E, 6 N, 7 NE, 8 SE. Bargott starts in the middle.', actors: { boss: pt(0, 0), ...positions(spots), ...Object.fromEntries(bombs.map((p, i) => [`b${i}`, p])) } });
  const breaks = [[0], [1], [2], [3], [4], [5, 6], [], [7]];
  spots.forEach((p, i) => {
    a.stops.push({ id: `aim-${i}`, label: `Aim ${i + 1}`, caption: `Player ${i + 1} holds the bait position. Check the roll path before Bargott moves.`, effects: [{ kind: 'arrow', from: 'boss', to: p }] });
    a.stops.push({ id: `roll-${i}`, label: `Roll ${i + 1}`, caption: `Bargott rolls to player ${i + 1}.${i === 5 ? ' This path breaks the inner northeast and outer north bombs.' : i === 6 ? ' This roll repositions him for the final east bomb.' : ''}`, moveMs: 1000, actors: { boss: { ...p, facing: bearingTo(i ? spots[i - 1] : pt(0, 0), p) }, ...Object.fromEntries(breaks[i].map(j => [`b${j}`, { dead: true }])) } });
  });
  a.stops.push({ id: 'done', label: 'Bombs cleared', caption: 'Aim to destroy every bomb. Event only: missing one or two is survivable.' });
  return a;
}

function throwing(): MechanicAnimation {
  const spots = [pt(-65, 65), pt(-20, 65), pt(25, 65), pt(65, 65), pt(-65, 5), pt(-25, 5), pt(25, 5), pt(65, 5), pt(-60, -45), pt(60, -45)];
  const a = base('bargott-throwing', 'One-time phase: throw eight bombs north', 'B tokens represent ten available bombs in illustrative positions. Pick up and throw with interact. This mechanic happens once.', spots.map((_, i) => obj(`b${i}`, 'B')));
  a.grid = 5; a.gridLines = false;
  a.stops.push({ id: 'leave', label: 'Bargott leaps north', caption: 'Bargott leaves the arena, bombs spawn, and players are teleported away.', actors: { boss: pt(0, -112), ...positions(spots.slice(0, 8).map(p => pt(p.x, p.y + 14))), ...Object.fromEntries(spots.map((p, i) => [`b${i}`, p])) } });
  a.stops.push({ id: 'pickup', label: 'Interact: pick up', caption: 'Each player approaches a bomb and presses interact to carry it.', actors: { ...positions(spots.slice(0, 8)), ...Object.fromEntries(spots.slice(0, 8).map((_, i) => [`b${i}`, { hidden: true }])) } });
  a.stops.push({ id: 'north', label: 'Carry north', caption: 'Carry the bombs north toward Bargott.', actors: positions(players.map((_, i) => pt(-63 + i * 18, -72))) });
  for (let i = 0; i < 8; i++) a.stops.push({ id: `throw-${i}`, label: `${i + 1}/8 hits`, caption: `Player ${i + 1} presses interact again to throw. Land eight hits in total.`, effects: [{ kind: 'shot', from: `p${i + 1}`, to: 'boss' }], moveMs: 300, holdMs: 500 });
  a.stops.push({ id: 'done', label: 'Eight hits', caption: 'Eight bomb hits finish the mechanic. Event only: two bombs can be missed; two spare bombs remain in this example.' });
  return a;
}

const animations = [boulders(), orbs(), colors(), slimes(), stacks(), chains(), gaze(), limitCut(), throwing()].map(animation => {
  if (!animation.grid) return animation;
  // The existing square arena extends to ±151.2, beyond its inner grid.
  // Scale these schematic layouts so edge baits really sit near that wall.
  const scaled: MechanicAnimation = JSON.parse(JSON.stringify(animation), (key, value) =>
    ['x', 'y', 'r'].includes(key) && typeof value === 'number' ? Math.round(value * 16) / 10 : value);
  scaled.gridLines = false;
  if (scaled.id === 'bargott-throwing') scaled.stops[0].actors!.boss.y = -156;
  return scaled;
});
for (const animation of animations) animation.stops.forEach((stop, i) => { stop.id = String(i + 1); });
saveAnimations('aion-2/bargott', ...animations);
console.log('wrote the Bargott event raid animations');



