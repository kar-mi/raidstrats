import { describe, expect, test } from 'bun:test';
import { EncounterSearch } from '../src/lib/EncounterSearch';
import type { Raid, Strategy } from '../src/types';

const strategy = (s: Partial<Strategy>): Strategy => ({ id: 's', name: 'S', overview: '', reminders: [], updated: '2026-01-01', phases: [], ...s });
const raid = (id: string, encounters: Raid['encounters']): Raid => ({ id, gameId: 'g', name: id.toUpperCase(), description: '', status: 'published', encounters });

const raids: Raid[] = [
  raid('ludra', [{ id: 'ketu', name: 'Ketu', subtitle: 'The gazer', strategies: [
    strategy({ id: 'main', name: 'Main', attacks: [{ id: 'swipe', name: 'Tail Swipe', description: 'Frontal cleave' }], phases: [{ id: 'orbs', title: 'Falling Orbs', summary: 'Dodge the orbs', steps: ['Stack on the tank'] }] }),
    strategy({ id: 'alt', name: 'Alt', phases: [{ id: 'orbs', title: 'Falling Orbs', summary: '' }, { id: 'gaze', title: 'Gaze', summary: '' }] }),
  ] }]),
  raid('fire', [{ id: 'ignus', name: 'Ignus', subtitle: 'Orb keeper', strategies: [strategy({ phases: [{ id: 'p', title: 'Puddles', summary: '' }] })] }]),
];
const search = new EncounterSearch(raids);

describe('EncounterSearch', () => {
  test('links mechanics and attacks to their anchors, with ?strategy= only for non-default strategies', () => {
    const hrefs = search.entries.map(e => e.href);
    expect(hrefs).toContain('/games/g/raids/ludra/encounters/ketu#phase-orbs');
    expect(hrefs).toContain('/games/g/raids/ludra/encounters/ketu#attack-swipe');
    expect(hrefs).toContain('/games/g/raids/ludra/encounters/ketu?strategy=alt#phase-gaze');
  });

  test('lists a mechanic shared by several strategies once', () => {
    expect(search.entries.filter(e => e.title === 'Falling Orbs')).toHaveLength(1);
  });

  test('title matches rank above body matches, and every word must match', () => {
    expect(search.search('orb').map(e => e.title)).toEqual(['Falling Orbs', 'Ignus']);
    expect(search.search('falling orbs').map(e => e.title)).toEqual(['Falling Orbs']);
    expect(search.search('falling puddles')).toEqual([]);
    expect(search.search('   ')).toEqual([]);
  });

  test('searches step text and ranks the preferred raid first on ties', () => {
    expect(search.search('tank')[0].title).toBe('Falling Orbs');
    expect(search.search('s', 'fire')[0].raidId).toBe('fire');
  });
});
