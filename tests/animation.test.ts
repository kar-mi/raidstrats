import { describe, expect, test } from 'bun:test';
import { resolveFrames } from '../src/lib/animation';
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
const frames = resolveFrames(anim);
const get = (key: string) => frames.find(f => f.key === key)!;
describe('resolveFrames', () => {
  test('lists frames in order with variant keys', () => { expect(frames.map(f => f.key)).toEqual(['1', '2a', '2b', '3']); expect(frames.map(f => f.main)).toEqual([true, true, false, true]); });
  test('state carries over and omitted fields are kept', () => { expect(get('1').actors.p).toMatchObject({ x: 10, y: 20 }); expect(get('2a').actors.p).toMatchObject({ x: 10, y: -40, marker: 'eye' }); expect(get('2a').actors.add).toMatchObject({ x: 0, y: -50 }); });
  test('variants overlay the base stop', () => { expect(get('2a').actors.add.dead).toBe(true); expect(get('2b').actors.add.dead).toBe(false); expect(get('2b').actors.p.x).toBe(15); expect(get('2b').effects.map(e => e.kind)).toEqual(['arrow', 'puddle']); expect(get('2b').caption).toBe('Two. Miss.'); });
  test('main path continues from the first variant', () => { expect(get('3').actors.add.dead).toBe(true); expect(get('3').actors.p.x).toBe(0); expect(get('3').actors.p.marker).toBeUndefined(); });
  test('applies default timings', () => { expect(get('1')).toMatchObject({ moveMs: 1200, holdMs: 1800 }); });
});
