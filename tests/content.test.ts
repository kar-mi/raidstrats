import { describe, expect, test } from 'bun:test';
import { loadCatalog } from '../src/content/ContentLoader';
import { CatalogValidator } from '../src/content/CatalogValidator';
import type { AssetCheck } from '../src/content/Validator';
import { ApiRouter } from '../src/server/ApiRouter';
import { CatalogIndex, publishedOnly } from '../src/lib/CatalogIndex';
import type { AnimEffect, Catalog, MechanicAnimation } from '../src/types';

const validateCatalog = (c: unknown, assetExists?: AssetCheck) => new CatalogValidator(assetExists).validate(c);
const catalog = await loadCatalog();
const clone = () => structuredClone(catalog);
describe('content validation', () => {
  test('loads the content library', () => { expect(catalog.raids.map(r => r.id)).toEqual(['deus-research-base', 'draupnir', 'ferocious-den', 'fire-temple', 'krao-cave', 'ludra', 'shattered-arkanis', 'uruguru-canyon', 'vakron-sky-island']); expect(catalog.raids.map(r => r.encounters.length)).toEqual([3, 3, 3, 3, 3, 3, 3, 3, 3]); });
  test('supports a new game without component changes', () => { const c = clone(); c.games.push({ id: 'another-game', name: 'Another game', tagline: 'Another guide' }); const raid = structuredClone(c.raids[0]); raid.gameId = 'another-game'; delete raid.tags; c.raids.push(raid); expect(() => validateCatalog(c)).not.toThrow(); });
  test.each([
    ['unknown game', (c: Catalog) => { c.raids[0].gameId = 'missing'; }],
    ['duplicate raid', (c: Catalog) => { c.raids.push(c.raids[0]); }],
    ['duplicate encounter', (c: Catalog) => { c.raids[0].encounters.push(c.raids[0].encounters[0]); }],
    ['missing strategies', (c: Catalog) => { c.raids[0].encounters[0].strategies = []; }],
    ['invalid date', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].updated = '2026-02-30'; }],
    ['a related phase that does not exist', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].phases[0].related = ['nowhere']; }],
    ['a phase related to itself', (c: Catalog) => { const p = c.raids[0].encounters[0].strategies[0].phases[0]; p.related = [p.id]; }],
    ['unsafe URL', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].videos = [{ title: 'Bad URL', url: 'javascript:alert(1)' }]; }],
    ['unknown phase', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].videos = [{ title: 'Video', url: 'https://example.com/video', phaseId: 'missing' }]; }],
    ['asset traversal', (c: Catalog) => { c.raids[0].image = '/assets/../private.svg'; }],
    ['unknown raid tag', (c: Catalog) => { c.raids[0].tags = ['legendary']; }],
    ['duplicate raid tag', (c: Catalog) => { c.raids[0].tags = ['normal', 'normal']; }],
    ['strategy tag not on its raid', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].tags = ['conquest']; }],
    ['phase tag not on its raid', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].phases[0].tags = ['conquest']; }],
    ['attack tag not on its raid', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].attacks = [{ id: 'slash', name: 'Slash', description: 'Hits the tank.', tags: ['conquest'] }]; }],
    ['variant tag not on its raid', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].phases[0].variants = [{ tag: 'conquest', text: 'Harder.' }]; }],
    ['variant without text', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].phases[0].variants = [{ tag: 't1', text: '' }]; }],
    ['tag id reused across groups', (c: Catalog) => { c.games[0].tagGroups![1].tags.push({ id: 'sanctuary', name: 'Sanctuary' }); }],
    ['HP above 100%', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].phases[0].hp = [{ from: 120 }]; }],
    ['HP window ending above its start', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].phases[0].hp = [{ from: 40, to: 60 }]; }],
    ['empty HP windows', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].phases[0].hp = []; }],
    ['duplicate attack', (c: Catalog) => { const a = { id: 'slash', name: 'Slash', description: 'Hits the tank.' }; c.raids[0].encounters[0].strategies[0].attacks = [a, a]; }],
    ['attack unlocking above 100%', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].attacks = [{ id: 'slash', name: 'Slash', description: 'Hits the tank.', unlocksAt: 101 }]; }],
    ['unknown raid status', (c: Catalog) => { (c.raids[0] as { status: string }).status = 'live'; }],
    ['published raid without a date', (c: Catalog) => { c.raids[0].status = 'published'; delete c.raids[0].published; }],
    ['bad published date', (c: Catalog) => { c.raids[0].published = '2026-13-01'; }],
    ['tag group without tags', (c: Catalog) => { c.games[0].tagGroups![0].tags = []; }],
  ])('rejects %s', (_name, mutate) => { const c = clone(); mutate(c); expect(() => validateCatalog(c)).toThrow(); });
  test('accepts mechanic tags and variants on the raid', () => { const c = clone(); const p = c.raids[0].encounters[0].strategies[0].phases[0]; p.tags = ['t4']; p.variants = [{ tag: 't3', text: 'Two players are marked.' }]; expect(() => validateCatalog(c)).not.toThrow(); });
  test('rejects missing asset files', () => { const c = clone(); c.raids[0].image = '/assets/favicon.svg'; expect(() => validateCatalog(c, () => false)).toThrow('missing asset'); });
  test('accepts omitted optional media', () => { const c = clone(); delete c.raids[0].image; const s = c.raids[0].encounters[0].strategies[0]; delete s.videos; delete s.boards; delete s.diagrams; expect(() => validateCatalog(c)).not.toThrow(); });
});
describe('read API', () => {
  const call = (path: string, method = 'GET') => new ApiRouter(new CatalogIndex(catalog)).handle(new Request(`http://localhost${path}`, { method }));
  test('returns library, raid, and encounter', async () => { expect((await call('/api/library').json()).games[0].id).toBe('aion-2'); expect((await call('/api/games/aion-2/raids/ludra').json()).id).toBe('ludra'); expect((await call('/api/games/aion-2/raids/ludra/encounters/rahu').json()).id).toBe('rahu'); });
  test('returns consistent errors for unknown resources', async () => { for (const path of ['/api/nope', '/api/games/nope/raids/ludra', '/api/games/aion-2/raids/ludra/encounters/nope']) { const r = call(path); expect(r.status).toBe(404); expect((await r.json()).error.code).toBe('NOT_FOUND'); } });
  test('production serves only published raids', async () => {
    const published = publishedOnly(catalog);
    expect(published.raids.length).toBeGreaterThan(0);
    expect(published.raids.every(r => r.status === 'published')).toBe(true);
    const draft = catalog.raids.find(r => r.status === 'draft')!;
    const prod = new ApiRouter(new CatalogIndex(published));
    expect(prod.handle(new Request(`http://localhost/api/games/${draft.gameId}/raids/${draft.id}`)).status).toBe(404);
    expect(prod.handle(new Request('http://localhost/api/games/aion-2/raids/ludra')).status).toBe(200);
  });
  test('rejects writes', async () => { const r = call('/api/library', 'POST'); expect(r.status).toBe(405); expect(r.headers.get('Allow')).toBe('GET'); expect((await r.json()).error.code).toBe('METHOD_NOT_ALLOWED'); });
});
describe('mechanic animations', () => {
  const find = (c: Catalog) => c.raids.flatMap(r => r.encounters).flatMap(e => e.strategies).flatMap(s => s.phases).find(p => p.animations?.some(a => a.id === 'feeding-time-flow'))!;
  test('a valid animation passes', () => { const c = clone(); expect(find(c).animations![0].stops.length).toBeGreaterThan(1); expect(() => validateCatalog(c)).not.toThrow(); });
  test.each([
    ['unknown actor id', (a: MechanicAnimation) => { a.stops[1].actors!.nobody = { x: 0 }; }],
    ['unknown actor in a line', (a: MechanicAnimation) => { a.stops[1].effects = [{ kind: 'line', from: 'rahu', to: 'nobody' }]; }],
    ['duplicate stop id', (a: MechanicAnimation) => { a.stops[1].id = a.stops[0].id; }],
    ['bad actor kind', (a: MechanicAnimation) => { (a.actors[0] as { kind: string }).kind = 'dragon'; }],
    ['non-finite coordinate', (a: MechanicAnimation) => { a.stops[0].actors!.rahu = { x: Infinity }; }],
    ['negative duration', (a: MechanicAnimation) => { a.stops[0].holdMs = -1; }],
    ['a single variant', (a: MechanicAnimation) => { a.stops[1].variants = [{ id: 'a', label: 'A', caption: 'A' }]; }],
    ['empty stops', (a: MechanicAnimation) => { a.stops = []; }],
    ['tiles without a grid', (a: MechanicAnimation) => { delete a.grid; a.stops[0].effects = [{ kind: 'tiles', tone: 'miss', cells: ['A1'] }]; }],
    ['a cell off the grid', (a: MechanicAnimation) => { a.grid = 6; a.stops[0].effects = [{ kind: 'tiles', tone: 'miss', cells: ['G1'] }]; }],
    ['a bad tile tone', (a: MechanicAnimation) => { a.grid = 6; a.stops[0].effects = [{ kind: 'tiles', tone: 'hit' as 'miss', cells: ['A1'] }]; }],
    ['a grid that is too big', (a: MechanicAnimation) => { a.grid = 11; }],
    ['an option with one choice', (a: MechanicAnimation) => { a.options = [{ id: 'dir', label: 'Direction', choices: [{ id: 'l', label: 'L' }] }]; }],
    ['a case for an unknown option', (a: MechanicAnimation) => { a.stops[0].cases = [{ when: { nope: 'x' } }]; }],
    ['a case for an unknown choice', (a: MechanicAnimation) => { a.options = [{ id: 'dir', label: 'Direction', choices: [{ id: 'l', label: 'L' }, { id: 'r', label: 'R' }] }]; a.stops[0].cases = [{ when: { dir: 'up' } }]; }],
    ['a ring with no radius', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'ring', at: { x: 0, y: 0 }, r: 0 }]; }],
    ['a ring with a negative delay', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'ring', at: { x: 0, y: 0 }, r: 10, delayMs: -1 }]; }],
    ['a band with no width', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'band', from: { x: 0, y: 0 }, to: { x: 10, y: 10 }, width: 0 }]; }],
    ['a lightning line with an unknown hit', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'lightning', from: { x: -100, y: 0 }, to: { x: 100, y: 0 }, hit: 'both' as 'line' }]; }],
    ['a sweep with no gap width', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'sweep', from: { x: 0, y: 100 }, to: { x: 0, y: -100 }, gaps: [0], gapWidth: 0 }]; }],
    ['a sweep gap that is not a number', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'sweep', from: { x: 0, y: 100 }, to: { x: 0, y: -100 }, gaps: ['p1' as unknown as number] }]; }],
    ['a beam at an unknown actor', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'beam', from: 'nobody', fromDeg: 270, toDeg: 140 }]; }],
    ['a beam that does not turn', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'beam', from: 'rahu', fromDeg: 90, toDeg: 90 }]; }],
    ['a donut whose outer edge is inside its inner edge', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'donut', inner: 88, outer: 50 }]; }],
    ['a donut on a grid arena', (a: MechanicAnimation) => { a.grid = 6; a.stops[0].effects = [{ kind: 'donut', inner: 88 }]; }],
    ['a tornado with no end point', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'tornado', from: { x: 0, y: 0 } } as AnimEffect]; }],
    ['a cone at an unknown actor', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'cone', from: 'rahu', to: 'nobody', stage: 'telegraph' }]; }],
    ['a cone wider than a circle', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'cone', from: 'rahu', to: 'tank', stage: 'telegraph', angle: 400 }]; }],
    ['a cone with no stage', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'cone', from: 'rahu', to: 'tank' } as AnimEffect]; }],
    ['an orb with an unknown color', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'orb', at: { x: 0, y: 0 }, color: 'green' as 'red' }]; }],
    ['a bad ring tone', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'ring', at: { x: 0, y: 0 }, r: 10, tone: 'red' as 'purple' }]; }],
    ['a bad donut tone', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'donut', inner: 10, tone: 'red' as 'purple' }]; }],
    ['a cast whose above is not a boolean', (a: MechanicAnimation) => { a.stops[0].cast = { label: 'C', fromS: 5, toS: 2, totalS: 5, under: 'rahu', above: 'yes' as unknown as boolean }; }],
    ['a boss whose small is not a boolean', (a: MechanicAnimation) => { a.actors[0].small = 1 as unknown as boolean; }],
    ['a lane at an unknown actor', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'lane', from: 'rahu', to: 'nobody' }]; }],
    ['a lane with no width', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'lane', from: 'rahu', to: { x: 0, y: 0 }, width: 0 }]; }],
    ['a bad band tone', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'band', from: { x: 0, y: 0 }, to: { x: 0, y: 50 }, tone: 'green' as 'red' }]; }],
    ['an unknown player color',(a: MechanicAnimation) => { a.stops[0].actors = { rahu: { color: 'green' as 'red' } }; }],
    ['a stop shown for an unknown option', (a: MechanicAnimation) => { a.stops[1].when = { nope: 'x' }; }],
    ['a first stop with when', (a: MechanicAnimation) => { a.options = [{ id: 'dir', label: 'Direction', choices: [{ id: 'l', label: 'L' }, { id: 'r', label: 'R' }] }]; a.stops[0].when = { dir: 'r' }; }],
    ['an option shown for a later option', (a: MechanicAnimation) => { a.options = [{ id: 'x', label: 'X', when: { y: 'b' }, choices: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] }, { id: 'y', label: 'Y', choices: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] }]; }],
    ['a bad puddle tone', (a: MechanicAnimation) => { a.stops[0].effects = [{ kind: 'puddle', at: 'rahu', tone: 'glow' as 'aura' }]; }],
  ])('rejects %s', (_name, mutate) => { const c = clone(); mutate(find(c).animations![0]); expect(() => validateCatalog(c)).toThrow(); });
});
