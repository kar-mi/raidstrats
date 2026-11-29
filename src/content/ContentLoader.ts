import { dirname, resolve } from 'node:path';
import type { Catalog, Game, Raid } from '../types';
import { SafeDirectory, listFiles, readJson } from '../fs';
import { contentDir, publicDir } from '../paths';
import { CatalogValidator } from './CatalogValidator';
import { RaidFolder } from './RaidFolder';

export class ContentLoader {
  constructor(
    private readonly contentDir: string,
    private readonly assets: SafeDirectory,
  ) {}

  async load(): Promise<Catalog> {
    const validator = new CatalogValidator(src => this.assets.exists(src));
    const games = await readJson(resolve(this.contentDir, 'games.json'), 'games.json') as Game[];
    const raidValidator = this.within('games.json', () => validator.raids(validator.games(games)));
    const raids: Raid[] = [];
    for (const folder of this.raidFolders()) {
      const raid = await folder.read();
      this.within(folder.path, () => raidValidator.validate(raid, `raids[${raids.length}]`));
      raids.push(raid);
    }
    return { games, raids };
  }

  private raidFolders(): RaidFolder[] {
    return listFiles(this.contentDir, 'raids/*/*/raid.json').map(f => new RaidFolder(this.contentDir, dirname(f)));
  }

  private within<T>(file: string, run: () => T): T {
    try { return run(); }
    catch (e) { throw new Error(`${file}: ${(e as Error).message}`); }
  }
}

export function loadCatalog(content = contentDir, assets = publicDir): Promise<Catalog> {
  return new ContentLoader(content, new SafeDirectory(assets)).load();
}
