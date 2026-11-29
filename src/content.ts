import { resolve, relative, isAbsolute } from 'node:path';
import { existsSync } from 'node:fs';
import type { Catalog, Game, Raid } from './types';
import { cellCenter } from './lib/animation';

export const root = resolve(import.meta.dir, '..');
type Obj = Record<string, unknown>;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function validateCatalog(input: unknown, assetExists: (src: string) => boolean = () => true): asserts input is Catalog {
  const fail = (path: string, message: string): never => { throw new Error(`${path}: ${message}`); };
  const obj = (value: unknown, path: string): Obj => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Obj : fail(path, 'expected an object');
  const str = (value: unknown, path: string): string => typeof value === 'string' && value.trim() ? value : fail(path, 'expected non-empty text');
  const list = (value: unknown, path: string, nonempty = false): unknown[] => Array.isArray(value) && (!nonempty || value.length > 0) ? value : fail(path, nonempty ? 'expected a non-empty array' : 'expected an array');
  const id = (value: unknown, path: string) => { const s = str(value, path); if (!slug.test(s)) fail(path, 'expected a lowercase URL slug'); return s; };
  const unique = (values: unknown[], path: string) => { const ids = new Set<string>(); return values.map((v, i) => { const o = obj(v, `${path}[${i}]`); const key = id(o.id, `${path}[${i}].id`); if (ids.has(key)) fail(path, `duplicate id "${key}"`); ids.add(key); return o; }); };
  const url = (value: unknown, path: string) => { const s = str(value, path); let parsed: URL; try { parsed = new URL(s); } catch { return fail(path, 'expected an absolute HTTPS URL'); } if (parsed.protocol !== 'https:' || parsed.username || parsed.password) fail(path, 'expected an absolute HTTPS URL without credentials'); };
  const asset = (value: unknown, path: string) => { const s = str(value, path); if (!/^\/assets\/[a-zA-Z0-9_./-]+$/.test(s) || s.split('/').some(p => p === '..' || p === '.')) fail(path, 'expected a local /assets/ path'); if (!assetExists(s)) fail(path, `missing asset ${s}`); };
  const percent = (value: unknown, path: string) => { if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) fail(path, 'expected a percentage from 0 to 100'); return value as number; };
  const diagrams = (value: unknown, path: string) => { if (value === undefined) return; list(value, path).forEach((v, i) => { const p = `${path}[${i}]`; const d = obj(v, p); asset(d.src, `${p}.src`); str(d.alt, `${p}.alt`); str(d.caption, `${p}.caption`); }); };
  const animations = (value: unknown, path: string) => { if (value === undefined) return; unique(list(value, path), path).forEach((a, ai) => {
    const ap = `${path}[${ai}]`; str(a.title, `${ap}.title`); str(a.caption, `${ap}.caption`);
    if (a.grid !== undefined && (!Number.isInteger(a.grid) || (a.grid as number) < 2 || (a.grid as number) > 10)) fail(`${ap}.grid`, 'expected a whole number from 2 to 10');
    const optionChoices = new Map<string, Set<string>>();
    if (a.options !== undefined) unique(list(a.options, `${ap}.options`), `${ap}.options`).forEach((o, oi) => { const op = `${ap}.options[${oi}]`; str(o.label, `${op}.label`); const cs = unique(list(o.choices, `${op}.choices`, true), `${op}.choices`); if (cs.length < 2) fail(`${op}.choices`, 'expected at least 2 choices'); cs.forEach((c, ci) => str(c.label, `${op}.choices[${ci}].label`)); optionChoices.set(o.id as string, new Set(cs.map(c => c.id as string))); });
    const actors = unique(list(a.actors, `${ap}.actors`, true), `${ap}.actors`); const ids = new Set(actors.map(x => x.id as string));
    actors.forEach((x, i) => { const xp = `${ap}.actors[${i}]`; str(x.label, `${xp}.label`); if (!['boss', 'player', 'add'].includes(x.kind as string)) fail(`${xp}.kind`, 'expected boss, player or add'); if (x.role !== undefined && !['tank', 'healer', 'dps'].includes(x.role as string)) fail(`${xp}.role`, 'expected tank, healer or dps'); });
    const num = (v: unknown, p: string) => { if (typeof v !== 'number' || !Number.isFinite(v)) fail(p, 'expected a number'); };
    const ms = (v: unknown, p: string) => { if (v !== undefined && (typeof v !== 'number' || !Number.isFinite(v) || v < 0)) fail(p, 'expected a non-negative number'); };
    const actor = (v: unknown, p: string) => { if (typeof v !== 'string' || !ids.has(v)) fail(p, 'unknown actor'); };
    const point = (v: unknown, p: string) => { if (typeof v === 'string') return actor(v, p); const o = obj(v, p); num(o.x, `${p}.x`); num(o.y, `${p}.y`); };
    const states = (v: unknown, p: string) => { if (v === undefined) return; for (const [k, st] of Object.entries(obj(v, p))) { const sp = `${p}.${k}`; actor(k, sp); const s = obj(st, sp); for (const f of ['x', 'y']) if (s[f] !== undefined) num(s[f], `${sp}.${f}`); for (const f of ['hidden', 'dead']) if (s[f] !== undefined && typeof s[f] !== 'boolean') fail(`${sp}.${f}`, 'expected true or false'); if (s.marker !== undefined && s.marker !== null && s.marker !== 'eye') fail(`${sp}.marker`, 'expected eye or null'); } };
    const effects = (v: unknown, p: string) => { if (v === undefined) return; list(v, p).forEach((x, i) => { const ep = `${p}[${i}]`; const e = obj(x, ep);
      if (e.kind === 'line') { actor(e.from, `${ep}.from`); actor(e.to, `${ep}.to`); ms(e.castMs, `${ep}.castMs`); if (e.extend !== undefined && typeof e.extend !== 'boolean') fail(`${ep}.extend`, 'expected true or false'); if (e.result !== undefined && e.result !== 'hit' && e.result !== 'miss') fail(`${ep}.result`, 'expected hit or miss'); }
      else if (e.kind === 'puddle') { point(e.at, `${ep}.at`); if (e.r !== undefined) { num(e.r, `${ep}.r`); if ((e.r as number) <= 0) fail(`${ep}.r`, 'expected a positive number'); } }
      else if (e.kind === 'arrow') { point(e.from, `${ep}.from`); point(e.to, `${ep}.to`); }
      else if (e.kind === 'tiles') { if (a.grid === undefined) fail(`${ep}.kind`, 'tiles need a grid arena'); if (e.tone !== 'miss' && e.tone !== 'bait' && e.tone !== 'safe') fail(`${ep}.tone`, 'expected miss, bait or safe'); list(e.cells, `${ep}.cells`, true).forEach((c, ci) => { if (typeof c !== 'string' || !cellCenter(c, a.grid as number)) fail(`${ep}.cells[${ci}]`, 'expected a cell on the grid, like A1'); }); }
      else if (e.kind === 'orb') point(e.at, `${ep}.at`);
      else if (e.kind === 'band') { const f = obj(e.from, `${ep}.from`), t = obj(e.to, `${ep}.to`); num(f.x, `${ep}.from.x`); num(f.y, `${ep}.from.y`); num(t.x, `${ep}.to.x`); num(t.y, `${ep}.to.y`); if (e.width !== undefined) { num(e.width, `${ep}.width`); if ((e.width as number) <= 0) fail(`${ep}.width`, 'expected a positive number'); } }
      else if (e.kind === 'ring') { const at = obj(e.at, `${ep}.at`); num(at.x, `${ep}.at.x`); num(at.y, `${ep}.at.y`); num(e.r, `${ep}.r`); if ((e.r as number) <= 0) fail(`${ep}.r`, 'expected a positive number'); ms(e.durMs, `${ep}.durMs`); }
      else fail(`${ep}.kind`, 'expected line, puddle, arrow, tiles, orb, band or ring'); }); };
    const short = (v: unknown, p: string) => { if (!/^[a-z0-9]+$/.test(str(v, p))) fail(p, 'expected lowercase letters and digits'); };
    unique(list(a.stops, `${ap}.stops`, true), `${ap}.stops`).forEach((st, si) => { const sp = `${ap}.stops[${si}]`; short(st.id, `${sp}.id`); str(st.label, `${sp}.label`); str(st.caption, `${sp}.caption`); ms(st.moveMs, `${sp}.moveMs`); ms(st.holdMs, `${sp}.holdMs`); states(st.actors, `${sp}.actors`); effects(st.effects, `${sp}.effects`);
      if (st.cases !== undefined) list(st.cases, `${sp}.cases`).forEach((x, ci) => { const cp = `${sp}.cases[${ci}]`; const c = obj(x, cp); const w = obj(c.when, `${cp}.when`); if (!Object.keys(w).length) fail(`${cp}.when`, 'expected at least one option'); for (const [k, v] of Object.entries(w)) if (!optionChoices.get(k)?.has(v as string)) fail(`${cp}.when.${k}`, 'unknown option or choice'); if (c.caption !== undefined) str(c.caption, `${cp}.caption`); states(c.actors, `${cp}.actors`); effects(c.effects, `${cp}.effects`); });
      if (st.variants !== undefined) { const vs = unique(list(st.variants, `${sp}.variants`), `${sp}.variants`); if (vs.length < 2) fail(`${sp}.variants`, 'expected at least 2 variants'); vs.forEach((v, vi) => { const vp = `${sp}.variants[${vi}]`; short(v.id, `${vp}.id`); str(v.label, `${vp}.label`); str(v.caption, `${vp}.caption`); states(v.actors, `${vp}.actors`); effects(v.effects, `${vp}.effects`); }); } });
  }); };
  const c = obj(input, 'catalog');
  const games = unique(list(c.games, 'games', true), 'games');
  const gameTags = new Map<unknown, Set<string>>();
  games.forEach((g, i) => {
    str(g.name, `games[${i}].name`); if (g.tagline !== undefined) str(g.tagline, `games[${i}].tagline`);
    const tags = new Set<string>(); gameTags.set(g.id, tags);
    if (g.tagGroups !== undefined) unique(list(g.tagGroups, `games[${i}].tagGroups`), `games[${i}].tagGroups`).forEach((tg, gi) => {
      const gp = `games[${i}].tagGroups[${gi}]`; str(tg.name, `${gp}.name`);
      unique(list(tg.tags, `${gp}.tags`, true), `${gp}.tags`).forEach((t, ti) => { str(t.name, `${gp}.tags[${ti}].name`); const key = t.id as string; if (tags.has(key)) fail(`${gp}.tags[${ti}].id`, `tag "${key}" is already used in another group`); tags.add(key); });
    });
  });
  const tagList = (value: unknown, path: string, allowed: Set<string>, scope: string) => { if (value === undefined) return; const seen = new Set<string>(); list(value, path).forEach((x, i) => { const t = id(x, `${path}[${i}]`); if (!allowed.has(t)) fail(`${path}[${i}]`, `unknown tag "${t}" for this ${scope}`); if (seen.has(t)) fail(path, `duplicate tag "${t}"`); seen.add(t); }); };
  const gameIds = new Set(games.map(g => g.id));
  const raidIds = new Set<string>();
  list(c.raids, 'raids').forEach((v, ri) => {
    const p = `raids[${ri}]`; const r = obj(v, p); id(r.id, `${p}.id`);
    if (!gameIds.has(r.gameId)) fail(`${p}.gameId`, 'unknown game');
    const key = `${r.gameId}/${r.id}`; if (raidIds.has(key)) fail(p, `duplicate raid ${key}`); raidIds.add(key);
    str(r.name, `${p}.name`); str(r.description, `${p}.description`);
    if (typeof r.sample !== 'boolean') fail(`${p}.sample`, 'expected true or false');
    if (r.image !== undefined) asset(r.image, `${p}.image`);
    if (r.difficulty !== undefined) str(r.difficulty, `${p}.difficulty`);
    tagList(r.tags, `${p}.tags`, gameTags.get(r.gameId)!, 'game');
    const raidTags = new Set((r.tags as string[] | undefined) ?? []);
    unique(list(r.encounters, `${p}.encounters`, true), `${p}.encounters`).forEach((e, ei) => {
      const ep = `${p}.encounters[${ei}]`; str(e.name, `${ep}.name`); str(e.subtitle, `${ep}.subtitle`);
      unique(list(e.strategies, `${ep}.strategies`, true), `${ep}.strategies`).forEach((s, si) => {
        const sp = `${ep}.strategies[${si}]`; str(s.name, `${sp}.name`); str(s.overview, `${sp}.overview`);
        const date = str(s.updated, `${sp}.updated`); if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) fail(`${sp}.updated`, 'expected a valid YYYY-MM-DD date');
        list(s.reminders, `${sp}.reminders`).forEach((x, i) => str(x, `${sp}.reminders[${i}]`));
        const phases = unique(list(s.phases, `${sp}.phases`, true), `${sp}.phases`);
        phases.forEach((ph, pi) => { const pp = `${sp}.phases[${pi}]`; str(ph.title, `${pp}.title`); str(ph.summary, `${pp}.summary`); list(ph.steps, `${pp}.steps`, true).forEach((x, i) => str(x, `${pp}.steps[${i}]`)); diagrams(ph.diagrams, `${pp}.diagrams`); animations(ph.animations, `${pp}.animations`); if (ph.hp !== undefined) list(ph.hp, `${pp}.hp`, true).forEach((x, i) => { const hp = `${pp}.hp[${i}]`; const w = obj(x, hp); const from = percent(w.from, `${hp}.from`); if (w.to !== undefined && percent(w.to, `${hp}.to`) >= from) fail(`${hp}.to`, 'expected a lower percentage than from'); }); for (const flag of ['hpApprox', 'repeats']) if (ph[flag] !== undefined && typeof ph[flag] !== 'boolean') fail(`${pp}.${flag}`, 'expected true or false'); if (ph.roleNotes !== undefined) list(ph.roleNotes, `${pp}.roleNotes`).forEach((x, i) => { const n = obj(x, `${pp}.roleNotes[${i}]`); str(n.role, `${pp}.roleNotes[${i}].role`); str(n.text, `${pp}.roleNotes[${i}].text`); }); });
        if (s.attacks !== undefined) unique(list(s.attacks, `${sp}.attacks`), `${sp}.attacks`).forEach((a, ai) => { const ap = `${sp}.attacks[${ai}]`; str(a.name, `${ap}.name`); str(a.description, `${ap}.description`); if (a.target !== undefined) str(a.target, `${ap}.target`); if (a.unlocksAt !== undefined) percent(a.unlocksAt, `${ap}.unlocksAt`); diagrams(a.diagrams, `${ap}.diagrams`); });
        diagrams(s.diagrams, `${sp}.diagrams`);
        tagList(s.tags, `${sp}.tags`, raidTags, 'raid');
        if (s.videos !== undefined) list(s.videos, `${sp}.videos`).forEach((x, i) => { const vp = `${sp}.videos[${i}]`; const video = obj(x, vp); str(video.title, `${vp}.title`); url(video.url, `${vp}.url`); if (video.phaseId !== undefined && !phases.some(ph => ph.id === video.phaseId)) fail(`${vp}.phaseId`, 'unknown phase'); });
        if (s.boards !== undefined) list(s.boards, `${sp}.boards`).forEach((x, i) => { const bp = `${sp}.boards[${i}]`; const b = obj(x, bp); str(b.title, `${bp}.title`); url(b.url, `${bp}.url`); });
      });
    });
  });
}

export async function loadCatalog(contentDir = resolve(root, 'content'), publicDir = resolve(root, 'public')): Promise<Catalog> {
  const read = async (file: string) => { try { return await Bun.file(resolve(contentDir, file)).json(); } catch (e) { throw new Error(`${file}: ${e instanceof Error ? e.message : e}`); } };
  const games = await read('games.json') as Game[];
  const files = [...new Bun.Glob('raids/**/*.json').scanSync({ cwd: contentDir })].sort();
  const raids: Raid[] = [];
  const assetExists = (src: string) => { const full = resolve(publicDir, `.${src}`); const rel = relative(publicDir, full); return !rel.startsWith('..') && !isAbsolute(rel) && existsSync(full); };
  try { validateCatalog({ games, raids: [] }, assetExists); } catch (e) { throw new Error(`games.json: ${(e as Error).message}`); }
  for (const file of files) { const raid = await read(file); try { validateCatalog({ games, raids: [...raids, raid] }, assetExists); } catch (e) { throw new Error(`${file}: ${(e as Error).message}`); } raids.push(raid); }
  return { games, raids };
}
