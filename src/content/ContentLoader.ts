import { dirname, resolve } from 'node:path';
import type { Catalog, Game, Raid } from '../types';
import { SafeDirectory } from '../fs/SafeDirectory';
import { toPosix } from '../fs/toPosix';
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
    const games = await this.readGames();
    const raidValidator = this.within('games.json', () => validator.raids(validator.games(games)));
    const raids: Raid[] = [];
    for (const folder of this.raidFolders()) {
      const raid = await folder.read();
      this.within(folder.path, () => raidValidator.validate(raid, `raids[${raids.length}]`));
      raids.push(raid);
    }
    return { games, raids };
  }

  private async readGames(): Promise<Game[]> {
    try { return await Bun.file(resolve(this.contentDir, 'games.json')).json(); }
    catch (e) { throw new Error(`games.json: ${e instanceof Error ? e.message : e}`); }
  }

  private raidFolders(): RaidFolder[] {
    return [...new Bun.Glob('raids/*/*/raid.json').scanSync({ cwd: this.contentDir })]
      .map(f => dirname(toPosix(f)))
      .sort()
      .map(dir => new RaidFolder(this.contentDir, dir));
  }

  private within<T>(file: string, run: () => T): T {
    try { return run(); }
    catch (e) { throw new Error(`${file}: ${(e as Error).message}`); }
  }
}

export function loadCatalog(content = contentDir, assets = publicDir): Promise<Catalog> {
  return new ContentLoader(content, new SafeDirectory(assets)).load();
}
