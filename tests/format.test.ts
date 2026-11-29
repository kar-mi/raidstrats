import { expect, test } from 'bun:test';
import { describeHp, formatHp, pad, plural } from '../src/lib/format';

test('formats trigger points, ranges and until-kill windows', () => {
  expect(formatHp([{ from: 66 }])).toBe('66%');
  expect(formatHp([{ from: 80, to: 0 }], true)).toBe('~80% → kill');
  expect(formatHp([{ from: 90, to: 80 }, { from: 60, to: 50 }])).toBe('90–80%, 60–50%');
});

test('describes HP windows for screen readers', () => {
  expect(describeHp([{ from: 50 }])).toBe('At 50% boss HP');
  expect(describeHp([{ from: 80, to: 0 }], true)).toBe('Roughly from 80% boss HP until the kill');
});

test('pads and pluralises counts', () => {
  expect(pad(3)).toBe('03');
  expect(plural(1, 'raid')).toBe('1 raid');
  expect(plural(2, 'strategy', 'strategies')).toBe('2 strategies');
});
