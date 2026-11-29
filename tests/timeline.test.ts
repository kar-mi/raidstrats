import { describe, expect, test } from 'bun:test';
import type { AnimEffect } from '../src/types';
import type { Frame } from '../src/lib/animation/FrameResolver';
import { FADE_MS, FLASH_MS, FrameTimeline, RING_MS } from '../src/lib/animation/Timeline';
import { Grid } from '../src/lib/animation/Grid';
import { bandPoints, lineEnd } from '../src/lib/animation/geometry';

const frame = (effects: AnimEffect[], moveMs = 1000, holdMs = 2000): Frame => ({ key: '1', stopIndex: 0, main: true, actors: {}, effects, caption: '', moveMs, holdMs });
const line: AnimEffect = { kind: 'line', from: 'a', to: 'b', castMs: 2000 };
const arrow: AnimEffect = { kind: 'arrow', from: 'a', to: { x: 0, y: 0 } };

describe('FrameTimeline', () => {
  test('actors arrive after moving; effects fade in afterwards', () => {
    const tl = new FrameTimeline(frame([]), false);
    expect([tl.lead, tl.arrive, tl.end, tl.holdEnd]).toEqual([0, 1000, 1000 + FADE_MS, 1000 + FADE_MS + 2000]);
    expect(tl.at(500).movement).toBe(0.5);
    expect(tl.at(1000 + FADE_MS / 2).effectAlpha).toBe(0.5);
  });
  test('arrows lead the movement, then rest dimmed', () => {
    const tl = new FrameTimeline(frame([arrow]), false);
    expect(tl.lead).toBe(900);
    expect(tl.at(100).movement).toBe(0);
    expect(tl.at(FADE_MS).arrowAlpha).toBe(1);
    expect(tl.at(tl.arrive + 10 * FADE_MS).arrowAlpha).toBe(0.4);
  });
  test('lines cast, land, then flash out; puddles wait for the impact', () => {
    const tl = new FrameTimeline(frame([line, { kind: 'puddle', at: 'b' }]), false);
    expect(tl.cast).toBe(600);
    expect(tl.at(tl.impact - 1).lineDone).toBe(false);
    expect(tl.at(tl.impact - 1).puddleAlpha).toBe(0);
    const landed = tl.at(tl.impact);
    expect(landed.lineDone).toBe(true);
    expect(landed.line).toMatchObject({ progress: 1, casting: 0 });
    expect(landed.line.flash).toBeCloseTo(0.9);
    expect(tl.at(tl.impact + FLASH_MS + 1).line).toMatchObject({ glow: 0, flash: 0 });
    expect(tl.end).toBe(tl.impact + FLASH_MS);
  });
  test('rings expand once, then rest half-way out', () => {
    const tl = new FrameTimeline(frame([{ kind: 'ring', at: { x: 0, y: 0 }, r: 50 }]), false);
    expect(tl.end).toBe(tl.arrive + RING_MS + FADE_MS);
    expect(tl.at(tl.arrive - 1).ring(50)).toEqual({ radius: 0, alpha: 0 });
    expect(tl.at(tl.arrive + RING_MS / 2).ring(50).radius).toBe(25);
    expect(tl.at(tl.arrive + RING_MS + FADE_MS).ring(50)).toEqual({ radius: 25, alpha: 0.85 });
  });
  test('reduced motion shows every frame settled', () => {
    const tl = new FrameTimeline(frame([arrow, line]), true);
    expect([tl.lead, tl.arrive]).toEqual([0, 0]);
    const m = tl.at(1e9);
    expect([m.movement, m.arrowAlpha, m.line.progress]).toEqual([1, 1, 1]);
  });
});

describe('geometry', () => {
  test('extended lines stop at the arena edge', () => {
    expect(lineEnd({ x: 0, y: 0 }, { x: 0, y: -10 }, true)).toEqual({ x: 0, y: -100 });
    expect(lineEnd({ x: 0, y: 0 }, { x: 0, y: -10 })).toEqual({ x: 0, y: -10 });
  });
  test('bands are rectangles around their centre line', () => {
    expect(bandPoints({ x: 0, y: 0 }, { x: 10, y: 0 }, 4)).toBe('0,2 10,2 10,-2 0,-2');
  });
  test('grids list their inner lines', () => {
    expect(new Grid(4).innerLines()).toEqual([-42, 0, 42]);
  });
});
