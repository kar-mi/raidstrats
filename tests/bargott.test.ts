import { expect, test } from 'bun:test';
import { FrameResolver } from '../src/lib/animation/FrameResolver';
import { animation, dist, raid } from './helpers';
import { lerp } from '../src/lib/animation/geometry';

test.each(['safe', 'shortcut'])('Klawfly collects every orb and preserves global color timing (%s)', collection => {
  const frames = new FrameResolver(animation('bargott', 'klawfly-orbs')).frames({ collection });
  for (let i = 1; i < frames.length; i++) {
    const previous = frames[i - 1], current = frames[i];
    const collected = Object.keys(current.actors).filter(id => id.startsWith('o') && !previous.actors[id].dead && current.actors[id].dead);
    for (const id of collected) {
      expect(previous.actors[id].color).toBe(collection === 'shortcut' && id === 'o1' ? 'orange' : 'dark');
      for (const [other, state] of Object.entries(current.actors)) if (other.startsWith('o') && !state.dead) expect(state.color).toBe('orange');
    }
    expect(current.cast).toBeUndefined();
    for (const id of collected) expect(dist(current.actors[id], current.actors[`p${Number(id.slice(1)) + 1}`])).toBeLessThan(.1);
    // Waiting players must not intercept any moving orb before their turn.
    for (let j = 0; j < 8; j++) {
      if (previous.actors[`o${j}`].dead || current.actors[`o${j}`].dead) continue;
      for (let k = 0; k < 8; k++) {
        if (previous.actors[`o${k}`].dead) continue;
        for (let t = 0; t <= 1; t += .1) {
          const player = lerp(previous.actors[`p${j + 1}`], current.actors[`p${j + 1}`], t);
          const orb = lerp(previous.actors[`o${k}`], current.actors[`o${k}`], t);
          expect(dist(player, orb)).toBeGreaterThan(9.7);
        }
      }
    }
  }
  for (let i = 0; i < 8; i++) expect(frames.at(-1)!.actors[`o${i}`].dead).toBe(true);
});

test('Klawfly marks four pre-positioned baiters and returns to center before cover', () => {
  const frames = new FrameResolver(animation('bargott', 'klawfly-boulders')).frames();
  for (let i = 0; i < 4; i++) {
    expect(frames[0].actors[`p${i + 1}`].marker).toBe(i + 1);
    expect(dist(frames[0].actors[`p${i + 1}`], frames[0].actors[`b${i}`])).toBeLessThan(22);
  }
  const cover = frames.find(f => f.label === 'Hide behind the boulder')!;
  expect(cover.actors.boss.x).toBe(0);
  expect(cover.actors.boss.y).toBe(0);
  expect(cover.actors.b4.dead).toBe(false);
});

test.each(['violet', 'red'])('all eight players bait, dodge, and take matching buffs (%s)', order => {
  const frames = new FrameResolver(animation('bargott', 'blatt-colors')).frames({ order });
  for (const frame of frames) {
    for (let i = 0; i < 8; i++) {
      const player = frame.actors[`p${i + 1}`], target = frame.actors[`target${i}`];
      if (frame.label === 'Bait lines between puddles') expect(dist(player, target)).toBeLessThan(.1);
      if (frame.label === 'Dodge the line attacks') {
        const distanceFromLine = Math.abs(player.x * target.y - player.y * target.x) / Math.hypot(target.x, target.y);
        expect(distanceFromLine).toBeGreaterThan(8);
      }
      if (frame.label === 'Arena-wide color attack') {
        const pulse = frame.effects.find(e => e.kind === 'puddle' && e.pulse)!;
        expect(pulse.kind === 'puddle' && pulse.tone).toBe(player.color);
      }
    }
  }
});

test('one slime sequence shows two surviving pairs and both timing failures', () => {
  const mechanic = animation('bargott', 'blatt-slimes');
  expect(mechanic.options).toBeUndefined();
  const frames = new FrameResolver(mechanic).frames();
  for (const frame of frames) for (let i = 0; i < 8; i++) {
    expect(dist(frame.actors[`p${i + 1}`], frame.actors[`s${Math.floor(i / 2)}`]) + 6.5).toBeLessThan(28);
  }
  const final = frames.at(-1)!;
  for (let i = 0; i < 8; i++) expect(final.actors[`p${i + 1}`].dead).toBe(i < 2 || i > 5);
  expect(final.actors.s0.dead).toBe(true);
  expect(final.actors.s3.dead).toBe(false);
  expect(frames.find(f => f.label === 'Lethal attack lands')!.effects.some(e => e.kind === 'puddle' && e.pulse)).toBe(true);
});

test('each bomb destroyed by a numbered roll lies on that roll path', () => {
  const frames = new FrameResolver(animation('bargott', 'bargott-limit-cut')).frames();
  for (let i = 1; i < frames.length; i++) {
    const previous = frames[i - 1], current = frames[i];
    for (let j = 0; j < 8; j++) {
      const before = previous.actors[`b${j}`], after = current.actors[`b${j}`];
      if (!before.dead && after.dead) {
        const start = previous.actors.boss, end = current.actors.boss;
        expect(Math.abs(dist(start, before) + dist(before, end) - dist(start, end))).toBeLessThan(.1);
      }
    }
  }
  for (let i = 0; i < 8; i++) expect(frames.at(-1)!.actors[`b${i}`].dead).toBe(true);
});

test('Bargott repeats everything except the one-time throwing phase', () => {
  const phases = raid('bargott').encounters.find(e => e.id === 'terminator-bargott')!.strategies[0].phases;
  expect(phases.filter(p => !p.repeats).map(p => p.id)).toEqual(['throwing-bombs']);
});


