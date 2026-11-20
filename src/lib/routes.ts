import type { Catalog, Encounter, Raid } from '../types';

export const raidPath = (r: Raid) => `/games/${r.gameId}/raids/${r.id}`;
export const encounterPath = (r: Raid, e: Encounter) => `${raidPath(r)}/encounters/${e.id}`;
export const pad = (n: number) => String(n).padStart(2, '0');

/** Resolves `/games/:game[/raids/:raid[/encounters/:encounter]]` against the catalog. */
export function parseRoute(pathname: string, catalog: Catalog) {
  const parts = pathname.replace(/\/$/, '').split('/').filter(Boolean);
  const game = catalog.games.find(g => parts[0] === 'games' && g.id === parts[1]);
  const raid = catalog.raids.find(r => game && r.gameId === game.id && parts[2] === 'raids' && r.id === parts[3]);
  const encounter = raid?.encounters.find(e => parts[4] === 'encounters' && e.id === parts[5]);
  const valid = parts.length === 0 || (parts.length === 2 && !!game) || (parts.length === 4 && !!raid) || (parts.length === 6 && !!encounter);
  return { game, raid, encounter, valid };
}
