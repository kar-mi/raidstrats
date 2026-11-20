import { describe, expect, test } from 'bun:test';
import { loadCatalog, validateCatalog } from '../src/content';
import { apiResponse } from '../src/api';
import type { Catalog } from '../src/types';
const catalog = await loadCatalog();
const clone = () => structuredClone(catalog);
describe('content validation', () => {
  test('loads sample library with multiple encounters and strategies', () => { expect(catalog.raids.length).toBe(3); expect(catalog.raids[0].encounters[0].strategies.length).toBe(2); });
  test('supports a new game without component changes', () => { const c = clone(); c.games.push({ id: 'another-game', name: 'Another game', tagline: 'Another guide' }); const raid = structuredClone(c.raids[0]); raid.gameId = 'another-game'; delete raid.tags; c.raids.push(raid); expect(() => validateCatalog(c)).not.toThrow(); });
  test.each([
    ['unknown game', (c: Catalog) => { c.raids[0].gameId = 'missing'; }],
    ['duplicate raid', (c: Catalog) => { c.raids.push(c.raids[0]); }],
    ['duplicate encounter', (c: Catalog) => { c.raids[0].encounters.push(c.raids[0].encounters[0]); }],
    ['missing strategies', (c: Catalog) => { c.raids[0].encounters[0].strategies = []; }],
    ['invalid date', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].updated = '2026-02-30'; }],
    ['unsafe URL', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].videos = [{ title: 'Bad URL', url: 'javascript:alert(1)' }]; }],
    ['unknown phase', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].videos = [{ title: 'Video', url: 'https://example.com/video', phaseId: 'missing' }]; }],
    ['asset traversal', (c: Catalog) => { c.raids[0].image = '/assets/../private.svg'; }],
    ['unknown raid tag', (c: Catalog) => { c.raids[0].tags = ['legendary']; }],
    ['duplicate raid tag', (c: Catalog) => { c.raids[0].tags = ['normal', 'normal']; }],
    ['strategy tag not on its raid', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].tags = ['hard']; }],
    ['tag id reused across groups', (c: Catalog) => { c.games[0].tagGroups![1].tags.push({ id: 'sanctuary', name: 'Sanctuary' }); }],
    ['HP above 100%', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].phases[0].hp = [{ from: 120 }]; }],
    ['HP window ending above its start', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].phases[0].hp = [{ from: 40, to: 60 }]; }],
    ['empty HP windows', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].phases[0].hp = []; }],
    ['duplicate attack', (c: Catalog) => { const a = { id: 'slash', name: 'Slash', description: 'Hits the tank.' }; c.raids[0].encounters[0].strategies[0].attacks = [a, a]; }],
    ['attack unlocking above 100%', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].attacks = [{ id: 'slash', name: 'Slash', description: 'Hits the tank.', unlocksAt: 101 }]; }],
    ['tag group without tags', (c: Catalog) => { c.games[0].tagGroups![0].tags = []; }],
  ])('rejects %s', (_name, mutate) => { const c = clone(); mutate(c); expect(() => validateCatalog(c)).toThrow(); });
  test('rejects missing asset files', () => { expect(() => validateCatalog(clone(), () => false)).toThrow('missing asset'); });
  test('accepts omitted optional media', () => { const c = clone(); delete c.raids[0].image; const s = c.raids[0].encounters[0].strategies[0]; delete s.videos; delete s.boards; delete s.diagrams; expect(() => validateCatalog(c)).not.toThrow(); });
});
describe('read API', () => {
  const call = (path: string, method = 'GET') => apiResponse(new Request(`http://localhost${path}`, { method }), catalog);
  test('returns library, raid, and encounter', async () => { expect((await call('/api/library').json()).games[0].id).toBe('aion-2'); expect((await call('/api/games/aion-2/raids/glass-citadel').json()).id).toBe('glass-citadel'); expect((await call('/api/games/aion-2/raids/glass-citadel/encounters/threshold-keeper').json()).strategies.length).toBe(2); });
  test('returns consistent errors for unknown resources', async () => { for (const path of ['/api/nope', '/api/games/nope/raids/glass-citadel', '/api/games/aion-2/raids/glass-citadel/encounters/nope']) { const r = call(path); expect(r.status).toBe(404); expect((await r.json()).error.code).toBe('NOT_FOUND'); } });
  test('rejects writes', async () => { const r = call('/api/library', 'POST'); expect(r.status).toBe(405); expect(r.headers.get('Allow')).toBe('GET'); expect((await r.json()).error.code).toBe('METHOD_NOT_ALLOWED'); });
});
