import type { Catalog, Encounter, Game, Raid } from '../types';

/** The catalog without draft raids, as production serves it. */
export const publishedOnly = (catalog: Catalog): Catalog => ({ ...catalog, raids: catalog.raids.filter(r => r.status === 'published') });

/** The type tags of a game: its first tag group (e.g. Sanctuary, Conquest). A raid's type starts its URL. */
export const typeTags = (game: Game | undefined) => game?.tagGroups?.[0]?.tags.map(t => t.id) ?? [];

/** Fills in each raid's `type`: its tag from the game's first tag group. */
export function withRaidTypes(catalog: Catalog): Catalog {
  const types = new Map(catalog.games.map(g => [g.id, typeTags(g)]));
  return { ...catalog, raids: catalog.raids.map(r => ({ ...r, type: types.get(r.gameId)?.find(t => r.tags?.includes(t)) })) };
}

export class CatalogIndex {
  readonly catalog: Catalog;

  constructor(catalog: Catalog) {
    this.catalog = withRaidTypes(catalog);
  }

  get games(): Game[] {
    return this.catalog.games;
  }

  game(id: string | undefined): Game | undefined {
    return this.catalog.games.find(g => g.id === id);
  }

  /** A game's raids, ordered by the tag order of its first tag group (e.g. Type); untagged raids last. */
  raidsFor(gameId: string): Raid[] {
    const order = this.raidTypes(gameId);
    const rank = (r: Raid) => {
      const i = order.findIndex(id => r.tags?.includes(id));
      return i < 0 ? order.length : i;
    };
    return this.catalog.raids.filter(r => r.gameId === gameId).sort((a, b) => rank(a) - rank(b));
  }

  /** The type tags a game's raids can use in their URL. */
  raidTypes(gameId: string): string[] {
    return typeTags(this.game(gameId));
  }

  raidOfType(gameId: string, type: string, raidId: string): Raid | undefined {
    const raid = this.raid(gameId, raidId);
    return raid?.type === type ? raid : undefined;
  }

  raid(gameId: string | undefined, raidId: string | undefined): Raid | undefined {
    return this.catalog.raids.find(r => r.gameId === gameId && r.id === raidId);
  }

  encounter(raid: Raid | undefined, id: string | undefined): Encounter | undefined {
    return raid?.encounters.find(e => e.id === id);
  }
}
