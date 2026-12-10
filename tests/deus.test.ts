import { describe, expect, test } from 'bun:test';
import { FrameResolver, type Choices } from '../src/lib/animation/FrameResolver';
import type { Point, PuddleEffect } from '../src/types';
import { animation, dist as gap, PLAYERS } from './helpers';

const frames = (id: string, choices: Choices = {}) => { const r = new FrameResolver(animation('deus-research-base', id)); return r.frames(choices).map(f => ({ ...f, title: r.title(f) })); };

describe('Deus Research Base', () => {
  const tethered: [string, string[]][] = [['all', PLAYERS.slice(1)], ['melee', ['melee']]];
  test.each(tethered)('Atiel\'s chained players run north, away from the tank (%s)', (choice, who) => {
    const run = frames('tether-shared-hit', { tethered: choice }).find(f => f.title.endsWith('Run north'))!;
    for (const p of who) {
      expect(gap(run.actors[p], run.actors.tank)).toBeGreaterThan(40);
      expect(run.actors[p].y).toBeLessThan(run.actors.tank.y - 40);
    }
  });

  test.each(tethered)('everyone stands inside Atiel\'s shared hit (%s)', choice => {
    const hit = frames('tether-shared-hit', { tethered: choice }).find(f => f.title.endsWith('Hit'))!;
    const circle = hit.effects.find((e): e is PuddleEffect => e.kind === 'puddle')!;
    for (const p of PLAYERS) expect(gap(hit.actors[p], circle.at as Point)).toBeLessThan(circle.r!);
  });
});
