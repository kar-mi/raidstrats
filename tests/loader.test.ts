import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cpSync, mkdtempSync, rmSync, writeFileSync, readFileSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalog } from '../src/content/ContentLoader';
import { contentDir, publicDir } from '../src/paths';

let dir: string;
const raidDir = () => join(dir, 'raids/aion-2/ludra');
const edit = (file: string, change: (json: any) => void) => {
  const path = join(raidDir(), file);
  const json = JSON.parse(readFileSync(path, 'utf8'));
  change(json);
  writeFileSync(path, JSON.stringify(json));
};
const load = () => loadCatalog(dir, publicDir);

beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'raidstrats-')); cpSync(contentDir, dir, { recursive: true }); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('raid folders', () => {
  test('assemble encounters and animations in order', async () => {
    const raid = (await load()).raids.find(r => r.id === 'ludra')!;
    expect(raid.encounters.map(e => e.id)).toEqual(['rahu', 'ketu', 'ludra']);
    const animation = raid.encounters[0].strategies[0].phases.flatMap(p => p.animations ?? [])[0];
    expect(animation.id).toBe('rahu-eye');
    expect(animation.stops.length).toBeGreaterThan(1);
  });
  test('rejects an unknown animation id', async () => {
    edit('encounters/rahu.json', e => { e.strategies[0].phases.find((p: any) => p.animations).animations = ['nope']; });
    await expect(load()).rejects.toThrow('unknown animation "nope"');
  });
  test('rejects an animation file no phase uses', async () => {
    writeFileSync(join(raidDir(), 'animations/spare.json'), JSON.stringify({ id: 'spare' }));
    await expect(load()).rejects.toThrow('animations/spare.json: not used by any phase');
  });
  test('rejects an animation whose id does not match its file', async () => {
    renameSync(join(raidDir(), 'animations/feeding-time-flow.json'), join(raidDir(), 'animations/renamed.json'));
    await expect(load()).rejects.toThrow('animations/renamed.json: id');
  });
  test('rejects an encounter file missing from raid.json', async () => {
    edit('raid.json', r => { r.encounters = ['rahu', 'ketu']; });
    await expect(load()).rejects.toThrow('encounters/ludra.json: not listed in raid.json');
  });
  test('reports validation errors with the raid folder', async () => {
    edit('encounters/ketu.json', e => { e.strategies[0].updated = 'soon'; });
    await expect(load()).rejects.toThrow(/raids\/aion-2\/ludra: raids\[\d+\]\.encounters\[1\]\.strategies\[0\]\.updated: expected a valid YYYY-MM-DD date/);
  });
});
