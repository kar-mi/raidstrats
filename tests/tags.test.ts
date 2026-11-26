import { describe, expect, test } from 'bun:test';
import { filtersToSearch, matchesFilters, parseFilters, tagNames } from '../src/lib/tags';
import type { Game } from '../src/types';

const game: Game = { id: 'g', name: 'G', tagline: 't', tagGroups: [
  { id: 'type', name: 'Type', tags: [{ id: 'sanctuary', name: 'Sanctuary' }, { id: 'conquest', name: 'Conquest' }] },
  { id: 'difficulty', name: 'Difficulty', tags: [{ id: 'normal', name: 'Normal' }, { id: 'hard', name: 'Hard' }] },
] };
const f = (type: string | null = null, difficulty: string | null = null) => ({ type, difficulty });

describe('tag filters', () => {
  test('no selection matches everything, including untagged raids', () => { expect(matchesFilters(['sanctuary'], f())).toBe(true); expect(matchesFilters(undefined, f())).toBe(true); });
  test('a selected tag must be present', () => { expect(matchesFilters(['conquest'], f('conquest'))).toBe(true); expect(matchesFilters(['conquest'], f('sanctuary'))).toBe(false); });
  test('AND across groups', () => { expect(matchesFilters(['sanctuary', 'normal'], f('sanctuary', 'hard'))).toBe(false); expect(matchesFilters(['sanctuary', 'normal', 'hard'], f('sanctuary', 'hard'))).toBe(true); });
  test('untagged raids are hidden once a filter is active', () => { expect(matchesFilters(undefined, f('sanctuary'))).toBe(false); });
  test('query round trip keeps one known tag per group and other parameters', () => {
    const parsed = parseFilters('?type=bogus,conquest,sanctuary&difficulty=hard&other=1', game);
    expect(parsed).toEqual({ type: 'conquest', difficulty: 'hard' });
    expect(parseFilters('?type=bogus', game).type).toBeNull();
    expect(filtersToSearch(f('sanctuary'), '?other=1&difficulty=hard')).toBe('?other=1&type=sanctuary');
    expect(filtersToSearch(f())).toBe('');
  });
  test('names follow group order', () => { expect(tagNames(game, ['hard', 'sanctuary', 'missing'])).toEqual(['Sanctuary', 'Hard']); });
});
