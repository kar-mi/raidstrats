import type { Catalog, Encounter, Game, Raid } from '../types';

/** The catalog without draft raids, as production serves it. */
export const publishedOnly = (catalog: Catalog): Catalog => ({ ...catalog, raids: catalog.raids.filter(r => r.status === 'published') });

export class CatalogIndex {
  constructor(readonly catalog: Catalog) {}

  get games(): Game[] {
    return this.catalog.games;
  }

  game(id: string | undefined): Game | undefined {
    return this.catalog.games.find(g => g.id === id);
  }

  /** A game's raids, ordered by the tag order of its first tag group (e.g. Type); untagged raids last. */
  raidsFor(gameId: string): Raid[] {
    const order = this.game(gameId)?.tagGroups?.[0]?.tags.map(t => t.id) ?? [];
    const rank = (r: Raid) => {
      const i = order.findIndex(id => r.tags?.includes(id));
      return i < 0 ? order.length : i;
    };
    return this.catalog.raids.filter(r => r.gameId === gameId).sort((a, b) => rank(a) - rank(b));
  }

  raid(gameId: string | undefined, raidId: string | undefined): Raid | undefined {
    return this.catalog.raids.find(r => r.gameId === gameId && r.id === raidId);
  }

  encounter(raid: Raid | undefined, id: string | undefined): Encounter | undefined {
    return raid?.encounters.find(e => e.id === id);
  }
}
