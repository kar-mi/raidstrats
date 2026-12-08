import { describe, expect, test } from 'bun:test';
import { FrameResolver, type Choices } from '../src/lib/animation/FrameResolver';
import { Grid } from '../src/lib/animation/Grid';
import type { MechanicAnimation } from '../src/types';

const anim: MechanicAnimation = {
  id: 'a', title: 'T', caption: 'C',
  actors: [{ id: 'boss', kind: 'boss', label: 'B' }, { id: 'p', kind: 'player', label: 'P' }, { id: 'add', kind: 'add', label: 'A' }],
  stops: [
    { id: '1', label: 'Start', caption: 'One.', actors: { p: { x: 10, y: 20 }, add: { x: 0, y: -50 } } },
    { id: '2', label: 'Bait', caption: 'Two.', actors: { p: { y: -40, marker: 'eye' } }, effects: [{ kind: 'arrow', from: 'p', to: { x: 0, y: -60 } }], variants: [
      { id: 'a', label: 'Hit', caption: 'Hit.', actors: { add: { dead: true } } },
      { id: 'b', label: 'Miss', caption: 'Miss.', actors: { p: { x: 15 } }, effects: [{ kind: 'puddle', at: 'add' }] },
    ] },
    { id: '3', label: 'End', caption: 'Three.', actors: { p: { marker: null, x: 0 } } },
  ],
};
const resolveFrames = (a: MechanicAnimation, given?: Choices) => new FrameResolver(a).frames(given);
const cellCenter = (cell: string, n: number) => new Grid(n).cellCenter(cell);
const frames = resolveFrames(anim);
const get = (key: string) => frames.find(f => f.key === key)!;
describe('resolveFrames', () => {
  test('lists frames in order with variant keys', () => { expect(frames.map(f => f.key)).toEqual(['1', '2a', '2b', '3']); expect(frames.map(f => f.main)).toEqual([true, true, false, true]); });
  test('state carries over and omitted fields are kept', () => { expect(get('1').actors.p).toMatchObject({ x: 10, y: 20 }); expect(get('2a').actors.p).toMatchObject({ x: 10, y: -40, marker: 'eye' }); expect(get('2a').actors.add).toMatchObject({ x: 0, y: -50 }); });
  test('variants overlay the base stop', () => { expect(get('2a').actors.add.dead).toBe(true); expect(get('2b').actors.add.dead).toBe(false); expect(get('2b').actors.p.x).toBe(15); expect(get('2b').effects.map(e => e.kind)).toEqual(['arrow', 'puddle']); expect(get('2b').caption).toBe('Two. Miss.'); });
  test('main path continues from the first variant', () => { expect(get('3').actors.add.dead).toBe(true); expect(get('3').actors.p.x).toBe(0); expect(get('3').actors.p.marker).toBeUndefined(); });
  test('colors carry over until cleared', () => {
    const colored: MechanicAnimation = { ...anim, stops: [
      { id: '1', label: 'A', caption: 'A.', actors: { p: { color: 'red' } } },
      { id: '2', label: 'B', caption: 'B.', actors: { p: { x: 5 } } },
      { id: '3', label: 'C', caption: 'C.', actors: { p: { color: null } } },
    ] };
    expect(resolveFrames(colored).map(f => f.actors.p.color)).toEqual(['red', 'red', undefined]);
  });
  test('applies default timings', () => { expect(get('1')).toMatchObject({ moveMs: 1200, holdMs: 1800 }); });
});
describe('cellCenter', () => {
  test('maps grid cells to arena coordinates', () => { expect(cellCenter('A1', 6)).toEqual({ x: -70, y: -70 }); expect(cellCenter('F6', 6)).toEqual({ x: 70, y: 70 }); expect(cellCenter('D3', 6)).toEqual({ x: 14, y: -14 }); });
  test('rejects cells off the grid', () => { expect(cellCenter('G1', 6)).toBeNull(); expect(cellCenter('A7', 6)).toBeNull(); expect(cellCenter('a1', 6)).toBeNull(); });
});
describe('options', () => {
  const opt: MechanicAnimation = {
    id: 'o', title: 'T', caption: 'C',
    options: [{ id: 'dir', label: 'Direction', choices: [{ id: 'left', label: 'Left' }, { id: 'right', label: 'Right' }] }],
    actors: [{ id: 'p', kind: 'player', label: 'P' }],
    stops: [
      { id: '1', label: 'Start', caption: 'One.', actors: { p: { x: 0, y: 0 } } },
      { id: '2', label: 'Move', caption: 'Two.', cases: [
        { when: { dir: 'left' }, caption: 'Left.', actors: { p: { x: -10 } } },
        { when: { dir: 'right' }, caption: 'Right.', actors: { p: { x: 10 } }, effects: [{ kind: 'orb', at: 'p' }] },
      ] },
      { id: '3', label: 'Then', caption: 'Three.', actors: { p: { y: 5 } } },
    ],
  };
  test('defaults to the first choice', () => { const f = resolveFrames(opt); expect(f[1].actors.p.x).toBe(-10); expect(f[1].caption).toBe('Two. Left.'); });
  test('the selected choice applies and carries over', () => { const f = resolveFrames(opt, { dir: 'right' }); expect(f[1].actors.p.x).toBe(10); expect(f[1].effects.map(e => e.kind)).toEqual(['orb']); expect(f[2].actors.p).toMatchObject({ x: 10, y: 5 }); });
  test('unknown choices fall back to the default', () => { expect(new FrameResolver(opt).choices({ dir: 'up' })).toEqual({ dir: 'left' }); });
  test('frame count does not change with the choice', () => { expect(resolveFrames(opt, { dir: 'right' }).map(f => f.key)).toEqual(resolveFrames(opt).map(f => f.key)); });
  test('a stop with `when` shows only for its choice, and state carries past it', () => {
    const gated: MechanicAnimation = { ...opt, stops: [opt.stops[0], { id: '1d', label: 'Dodge', caption: 'Dodge.', when: { dir: 'right' }, actors: { p: { x: 7 } } }, opt.stops[2]] };
    const r = new FrameResolver(gated);
    expect(resolveFrames(gated).map(f => f.key)).toEqual(['1', '3']);
    expect(resolveFrames(gated)[1].actors.p.x).toBe(0);
    const right = resolveFrames(gated, { dir: 'right' });
    expect(right.map(f => [f.key, f.stopIndex])).toEqual([['1', 0], ['1d', 1], ['3', 2]]);
    expect(right[2].actors.p.x).toBe(7);
    expect(r.title(right[1])).toBe('1d. Dodge');
    expect(r.stops({ dir: 'right' }).map(s => s.id)).toEqual(['1', '1d', '3']);
  });
  test('an option with `when` is hidden and on its first choice unless it matches', () => {
    const two: MechanicAnimation = { ...opt, options: [...opt.options!, { id: 'strat', label: 'Strat', when: { dir: 'left' }, choices: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] }] };
    const r = new FrameResolver(two);
    expect(r.choices({ strat: 'b' })).toEqual({ dir: 'left', strat: 'b' });
    expect(r.choices({ dir: 'right', strat: 'b' })).toEqual({ dir: 'right', strat: 'a' });
    expect(r.options({ dir: 'right' }).map(o => o.id)).toEqual(['dir']);
    expect(r.options().map(o => o.id)).toEqual(['dir', 'strat']);
  });
});
