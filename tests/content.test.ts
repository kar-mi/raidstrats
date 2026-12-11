import { describe, expect, test } from 'bun:test';
import { CatalogValidator } from '../src/content/CatalogValidator';
import { loadCatalog } from '../src/content/ContentLoader';
import type { AssetCheck } from '../src/content/Validator';
import { CatalogIndex, publishedOnly } from '../src/lib/CatalogIndex';
import type { Catalog } from '../src/types';

const catalog = await loadCatalog();
const validateCatalog = (c: unknown, assetExists?: AssetCheck) => new CatalogValidator(assetExists).validate(c);
const clone = () => structuredClone(catalog);

describe('content validation', () => {
  test.each([
    ['unknown game', (c: Catalog) => { c.raids[0].gameId = 'missing'; }],
    ['duplicate raid', (c: Catalog) => { c.raids.push(c.raids[0]); }],
    ['unknown raid tag', (c: Catalog) => { c.raids[0].tags = ['legendary']; }],
    ['raid without a type tag', (c: Catalog) => { c.raids[0].tags = ['normal']; }],
    ['raid with two type tags', (c: Catalog) => { c.raids[0].tags = ['sanctuary', 'conquest']; }],
    ['invalid date', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].updated = '2026-02-30'; }],
    ['unsafe URL', (c: Catalog) => { c.raids[0].encounters[0].strategies[0].videos = [{ title: 'Bad URL', url: 'javascript:alert(1)' }]; }],
    ['asset traversal', (c: Catalog) => { c.raids[0].image = '/assets/../private.svg'; }],
  ])('rejects %s', (_name, mutate) => { const c = clone(); mutate(c); expect(() => validateCatalog(c)).toThrow(); });
  test('rejects missing asset files', () => { const c = clone(); c.raids[0].image = '/assets/favicon.svg'; expect(() => validateCatalog(c, () => false)).toThrow('missing asset'); });
});

test('the production build ships only published raids', () => {
  const published = new CatalogIndex(publishedOnly(catalog));
  expect(published.catalog.raids.length).toBeGreaterThan(0);
  expect(published.catalog.raids.every(r => r.status === 'published')).toBe(true);
  const draft = catalog.raids.find(r => r.status === 'draft');
  if (draft) expect(published.raid(draft.gameId, draft.id)).toBeUndefined();
});
