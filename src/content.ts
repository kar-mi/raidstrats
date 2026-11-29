import { resolve, relative, isAbsolute } from 'node:path';
import { existsSync } from 'node:fs';
import type { Catalog, Game, Raid } from './types';
import { validateCatalog } from './content/CatalogValidator';

export { validateCatalog };
export const root = resolve(import.meta.dir, '..');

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
