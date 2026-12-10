import { describe, expect, test } from 'bun:test';
import type { AnimEffect } from '../src/types';
import type { Frame } from '../src/lib/animation/FrameResolver';
import { BEAM_MS, CHARGE_MS, FADE_MS, FLASH_MS, FrameTimeline, RING_MS, SWEEP_MS, TORNADO_MS, TORNADO_WARN_MS } from '../src/lib/animation/FrameTimeline';
import { Grid } from '../src/lib/animation/Grid';
import { bandPoints, bandStrip, bearing, conePath, donutPath, lineEnd, outsideBandPath, sweepSegments } from '../src/lib/animation/geometry';

const frame = (effects: AnimEffect[], moveMs = 1000, holdMs = 2000): Frame => ({ key: '1', stopIndex: 0, label: 'Stop', main: true, actors: {}, effects, caption: '', moveMs, holdMs });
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
  test('a lightning line charges in yellow, strikes purple and stays down', () => {
    const tl = new FrameTimeline(frame([{ kind: 'lightning', from: { x: -100, y: 0 }, to: { x: 100, y: 0 }, hit: 'line' }]), false);
    // It charges from the start, while actors move.
    const strike = FADE_MS + CHARGE_MS;
    expect(tl.end).toBe(strike + FLASH_MS + FADE_MS);
    expect(tl.at(FADE_MS + CHARGE_MS / 2).lightning('line')).toEqual({ telegraph: 1, fill: 0.5, line: 0, outside: 0, flash: 0 });
    expect(tl.at(strike).lightning('line')).toMatchObject({ telegraph: 0, line: 1, flash: 1 });
    expect(tl.at(tl.holdEnd).lightning('line')).toMatchObject({ line: 1, flash: 0 });
  });
  test('a lightning line waits for actors to arrive before striking', () => {
    const tl = new FrameTimeline(frame([{ kind: 'lightning', from: { x: -100, y: 0 }, to: { x: 100, y: 0 }, hit: 'line', chargeMs: 100 }], 5000), false);
    expect(tl.at(tl.arrive - 1).lightning('line', 100)).toMatchObject({ telegraph: 1, line: 0 });
    expect(tl.at(tl.arrive).lightning('line', 100)).toMatchObject({ telegraph: 0, line: 1, flash: 1 });
  });
  test('an outside hit keeps the line down while actors move in, then strikes outside', () => {
    const tl = new FrameTimeline(frame([{ kind: 'lightning', from: { x: -100, y: 0 }, to: { x: 100, y: 0 }, hit: 'outside' }]), false);
    expect(tl.at(0).lightning('outside')).toMatchObject({ line: 1, outside: 0 });
    expect(tl.at(tl.arrive + FADE_MS).lightning('outside')).toMatchObject({ line: 1, outside: 1, flash: 1 });
    expect(tl.at(tl.holdEnd).lightning('outside')).toMatchObject({ line: 0, outside: 1, flash: 0 });
    expect(new FrameTimeline(tl.frame, true).at(0).lightning('outside')).toMatchObject({ line: 0, outside: 1 });
  });
  test('walls sweep across once, then rest half-way', () => {
    const tl = new FrameTimeline(frame([{ kind: 'sweep', from: { x: 0, y: 100 }, to: { x: 0, y: -100 } }]), false);
    expect(tl.end).toBe(tl.arrive + SWEEP_MS + FADE_MS);
    expect(tl.at(tl.arrive - 1).sweep()).toEqual({ progress: 0, alpha: 0 });
    expect(tl.at(tl.arrive + SWEEP_MS / 4).sweep()).toEqual({ progress: 0.25, alpha: 1 });
    expect(tl.at(tl.arrive + SWEEP_MS + FADE_MS).sweep()).toEqual({ progress: 0.5, alpha: 0.85 });
  });
  test('beams turn once, then rest dimmed at their end', () => {
    const tl = new FrameTimeline(frame([{ kind: 'beam', from: 'a', fromDeg: 270, toDeg: 140 }]), false);
    expect(tl.end).toBe(tl.arrive + BEAM_MS + FADE_MS);
    expect(tl.at(tl.arrive - 1).beam()).toEqual({ progress: 0, alpha: 0 });
    expect(tl.at(tl.arrive + BEAM_MS / 2).beam()).toEqual({ progress: 0.5, alpha: 1 });
    expect(tl.at(tl.holdEnd).beam()).toEqual({ progress: 1, alpha: 0.6 });
    expect(new FrameTimeline(tl.frame, true).at(0).beam()).toEqual({ progress: 1, alpha: 0.6 });
  });
  test('compass bearings point north, east, south and west', () => {
    expect(bearing({ x: 0, y: 0 }, 0, 10)).toEqual({ x: 0, y: -10 });
    expect(bearing({ x: 0, y: 0 }, 90, 10)).toEqual({ x: 10, y: 0 });
    expect(bearing({ x: 0, y: 0 }, 180, 10)).toEqual({ x: 0, y: 10 });
    expect(bearing({ x: 0, y: 0 }, 270, 10)).toEqual({ x: -10, y: 0 });
  });
  test('a delayed ring starts later and pushes back the end', () => {
    const tl = new FrameTimeline(frame([{ kind: 'ring', at: { x: 0, y: 0 }, r: 50 }, { kind: 'ring', at: { x: 0, y: 0 }, r: 50, delayMs: 800 }]), false);
    expect(tl.end).toBe(tl.arrive + 800 + RING_MS + FADE_MS);
    expect(tl.at(tl.arrive + 400).ring(50, RING_MS, 800)).toEqual({ radius: 0, alpha: 0 });
    expect(tl.at(tl.arrive + 800 + RING_MS / 2).ring(50, RING_MS, 800).radius).toBe(25);
  });
  test('staggered rings rest at one shared moment, so the later ring stays behind', () => {
    const tl = new FrameTimeline(frame([{ kind: 'ring', at: { x: 0, y: 0 }, r: 50, durMs: 4000 }, { kind: 'ring', at: { x: 0, y: 0 }, r: 50, durMs: 4000, delayMs: 1000 }]), false);
    const first = tl.at(tl.holdEnd).ring(50, 4000);
    const second = tl.at(tl.holdEnd).ring(50, 4000, 1000);
    expect(first.radius).toBe(25);
    expect(second.radius).toBeGreaterThan(0);
    expect(second.radius).toBeLessThan(first.radius);
    expect(new FrameTimeline(tl.frame, true).at(0).ring(50, 4000, 1000).radius).toBe(second.radius);
  });
  test('the longest ring or sweep sets the end', () => {
    const tl = new FrameTimeline(frame([{ kind: 'ring', at: { x: 0, y: 0 }, r: 50 }, { kind: 'sweep', from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, durMs: 4000 }]), false);
    expect(tl.end).toBe(tl.arrive + 4000 + FADE_MS);
  });
  test('tornadoes show their yellow path, travel once, then rest half-way; the longest sets the end', () => {
    const t = (durMs?: number): AnimEffect => ({ kind: 'tornado', from: { x: 0, y: 0 }, to: { x: 0, y: -86 }, durMs });
    const tl = new FrameTimeline(frame([t(), t(3000)]), false);
    const start = tl.arrive + TORNADO_WARN_MS;
    expect(tl.end).toBe(start + 3000 + FADE_MS);
    expect(tl.at(tl.arrive - 1).travel()).toEqual({ telegraph: 0, progress: 0, alpha: 0 });
    expect(tl.at(tl.arrive + FADE_MS).travel()).toEqual({ telegraph: 1, progress: 0, alpha: 0 });
    expect(tl.at(start + TORNADO_MS / 4).travel()).toEqual({ telegraph: 1, progress: 0.25, alpha: 1 });
    expect(tl.at(start + TORNADO_MS + FADE_MS).travel()).toEqual({ telegraph: 0.85, progress: 0.5, alpha: 0.85 });
  });
  test('a cone telegraph fills outward in yellow and stays', () => {
    const tl = new FrameTimeline(frame([{ kind: 'cone', from: 'a', to: 'b', stage: 'telegraph', chargeMs: 2000 }]), false);
    expect(tl.end).toBe(tl.arrive + FADE_MS + 2000 + FADE_MS);
    expect(tl.at(tl.arrive + FADE_MS + 1000).cone('telegraph', 1, 2000)).toEqual({ telegraph: 1, fill: 0.5, hit: 0, flash: 0 });
    expect(tl.at(tl.holdEnd).cone('telegraph', 1, 2000)).toMatchObject({ telegraph: 1, fill: 1 });
    expect(tl.at(tl.holdEnd).cone('telegraph', 0.4, 2000).fill).toBeCloseTo(0.4);
  });
  test('a part-filled cone strike finishes filling while actors move out', () => {
    const tl = new FrameTimeline(frame([{ kind: 'cone', from: 'a', to: { x: 0, y: 30 }, stage: 'strike', fill: 0.4 }]), false);
    expect(tl.at(0).cone('strike', 0.4).fill).toBeCloseTo(0.4);
    expect(tl.at(tl.arrive / 2).cone('strike', 0.4).fill).toBeCloseTo(0.7);
    expect(tl.at(tl.arrive).cone('strike', 0.4)).toMatchObject({ fill: 1, hit: 1 });
  });
  test('a cone strike stays yellow while actors move out, then strikes', () => {
    const tl = new FrameTimeline(frame([{ kind: 'cone', from: 'a', to: { x: 0, y: 30 }, stage: 'strike' }]), false);
    expect(tl.at(0).cone('strike')).toEqual({ telegraph: 1, fill: 1, hit: 0, flash: 0 });
    expect(tl.at(tl.arrive).cone('strike')).toEqual({ telegraph: 0, fill: 1, hit: 1, flash: 1 });
    expect(tl.at(tl.holdEnd).cone('strike')).toMatchObject({ hit: 1, flash: 0 });
    expect(new FrameTimeline(tl.frame, true).at(0).cone('strike')).toMatchObject({ telegraph: 0, hit: 1 });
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
  test('outside bands are the arena circle with the band cut out', () => {
    expect(outsideBandPath({ x: 0, y: 0 }, { x: 10, y: 0 }, 4)).toBe('M-100 0A100 100 0 1 0 100 0A100 100 0 1 0 -100 0ZM0 2L10 2L10 -2L0 -2Z');
  });
  test('outside bands on a square arena cut the band out of the square', () => {
    expect(outsideBandPath({ x: 0, y: 0 }, { x: 10, y: 0 }, 4, 84)).toBe('M-84 -84H84V84H-84ZM0 2L10 2L10 -2L0 -2Z');
  });
  test('band strips sit between two offsets from the centre line', () => {
    expect(bandStrip({ x: 0, y: 0 }, { x: 10, y: 0 }, 1, 3)).toBe('0,1 10,1 10,3 0,3');
  });
  test('sweeping walls span the arena with gaps cut out', () => {
    // A south-to-north wall runs east-west, so a gap 50 to the right of its path is at x = 50; half-way across it sits on y = 0.
    const segs = sweepSegments({ x: 0, y: 100 }, { x: 0, y: -100 }, 0.5, [50], 20);
    expect(segs).toEqual([[{ x: -100, y: 0 }, { x: 40, y: 0 }], [{ x: 60, y: 0 }, { x: 100, y: 0 }]]);
    expect(sweepSegments({ x: 0, y: 100 }, { x: 0, y: -100 }, 0)).toHaveLength(1);
  });
  test('cones are sectors aimed at their target', () => {
    expect(conePath({ x: 0, y: 0 }, { x: 10, y: 0 }, 90, 10)).toBe('M0 0L7.07 -7.07A10 10 0 0 1 7.07 7.07Z');
    // Without a length the cone reaches the arena edge.
    expect(conePath({ x: 0, y: 0 }, { x: 0, y: 10 }, 60)).toContain('A100 100');
  });
  test('donuts are two circles drawn even-odd', () => {
    expect(donutPath(88)).toBe('M-100 0A100 100 0 1 0 100 0A100 100 0 1 0 -100 0ZM-88 0A88 88 0 1 0 88 0A88 88 0 1 0 -88 0Z');
  });
  test('grids list their inner lines', () => {
    expect(new Grid(4).innerLines()).toEqual([-42, 0, 42]);
  });
  test('the arena wall sits two cells out from the grid', () => {
    expect(new Grid(6).wall).toBe(140);
  });
  test('sweeping walls can reach past the round arena', () => {
    const [[a]] = sweepSegments({ x: 0, y: 100 }, { x: 0, y: -100 }, 0.5, [], 16, 200);
    expect(a.x).toBe(-200);
  });
});
