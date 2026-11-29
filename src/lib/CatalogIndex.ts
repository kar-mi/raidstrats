import type { Catalog, Encounter, Game, Raid } from '../types';

export class CatalogIndex {
  constructor(readonly catalog: Catalog) {}

  get games(): Game[] {
    return this.catalog.games;
  }

  game(id: string | undefined): Game | undefined {
    return this.catalog.games.find(g => g.id === id);
  }

  gameOf(raid: Raid): Game {
    return this.game(raid.gameId)!;
  }

  raidsFor(gameId: string): Raid[] {
    return this.catalog.raids.filter(r => r.gameId === gameId);
  }

  raid(gameId: string | undefined, raidId: string | undefined): Raid | undefined {
    return this.catalog.raids.find(r => r.gameId === gameId && r.id === raidId);
  }

  encounter(raid: Raid | undefined, id: string | undefined): Encounter | undefined {
    return raid?.encounters.find(e => e.id === id);
  }
}
