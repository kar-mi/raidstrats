import { describe, expect, test } from 'bun:test';
import { FrameResolver } from '../src/lib/animation/FrameResolver';
import { formatVariation, parseVariation } from '../src/lib/variation';
import type { MechanicAnimation } from '../src/types';

const anim: MechanicAnimation = {
  id: 'a', title: 'T', caption: 'C',
  options: [
    { id: 'breath', label: 'Breath', choices: [{ id: 'ne-sw', label: 'NE' }, { id: 'nw-se', label: 'NW' }] },
    { id: 'tanks', label: 'Tanks', choices: [{ id: 'v1', label: 'v1' }, { id: 'v2', label: 'v2' }, { id: 'v3', label: 'v3' }] },
  ],
  actors: [{ id: 'boss', kind: 'boss', label: 'B' }],
  stops: [{ id: '1', label: 'Start', caption: 'One.' }],
};

describe('formatVariation', () => {
  test('writes only non-default choices, in option order', () => {
    expect(formatVariation(anim, { tanks: 'v2', breath: 'nw-se' })).toBe('breath.nw-se,tanks.v2');
    expect(formatVariation(anim, { breath: 'ne-sw', tanks: 'v3' })).toBe('tanks.v3');
  });

  test('is empty for defaults, no choices, or no options', () => {
    expect(formatVariation(anim, { breath: 'ne-sw', tanks: 'v1' })).toBe('');
    expect(formatVariation(anim)).toBe('');
    expect(formatVariation({ ...anim, options: undefined }, { breath: 'nw-se' })).toBe('');
  });
});

describe('parseVariation', () => {
  test('round-trips formatVariation', () => {
    const choices = { breath: 'nw-se', tanks: 'v2' };
    expect(parseVariation(formatVariation(anim, choices))).toEqual(choices);
  });

  test('skips malformed pairs', () => {
    expect(parseVariation('')).toEqual({});
    expect(parseVariation('x,.a,b.,tanks.v3')).toEqual({ tanks: 'v3' });
  });

  test('unknown options and choices fall back to defaults when resolved', () => {
    expect(new FrameResolver(anim).choices(parseVariation('breath.up,ghost.v9,tanks.v3'))).toEqual({ breath: 'ne-sw', tanks: 'v3' });
  });
});
