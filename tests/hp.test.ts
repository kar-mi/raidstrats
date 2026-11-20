import { expect, test } from 'bun:test';
import { describeHp, formatHp } from '../src/lib/hp';

test('formats trigger points, ranges and until-kill windows', () => {
  expect(formatHp([{ from: 66 }])).toBe('66%');
  expect(formatHp([{ from: 80, to: 0 }], true)).toBe('~80% → kill');
  expect(formatHp([{ from: 90, to: 80 }, { from: 60, to: 50 }])).toBe('90–80%, 60–50%');
});

test('describes HP windows for screen readers', () => {
  expect(describeHp([{ from: 50 }])).toBe('At 50% boss HP');
  expect(describeHp([{ from: 80, to: 0 }], true)).toBe('Roughly from 80% boss HP until the kill');
});
