import type { Encounter, Game, Raid } from '../types';
import type { CatalogIndex } from './CatalogIndex';

/** The game the site's root (`/` and `/games`) sends visitors to, while the game list is closed. */
export const HOME_GAME_ID = 'aion-2';
/** The catalog JSON the app loads: written by `bun run build`, served live by the dev server. */
export const LIBRARY_PATH = '/library.json';
/** Paths that send visitors to the home game while the game list is closed. */
export const isHomeRedirect = (pathname: string) => /^\/(games\/?)?$/.test(pathname);

/** A game's home page. The one place to change when each game moves to its own subdomain. */
export const gamePath = (gameId: string) => `/games/${gameId}`;
/** The game a URL belongs to. Available before the catalog has loaded. */
export const gameIdFromPath = (pathname: string) => pathname.match(/^\/games\/([^/]+)/)?.[1];
export const raidPath = (r: Raid) => `${gamePath(r.gameId)}/raids/${r.id}`;
export const encounterPath = (r: Raid, e: Encounter) => `${raidPath(r)}/encounters/${e.id}`;
/** Where a raid link goes: its first encounter. Raids have no page of their own; the encounter rail lists the rest. */
export const raidEntryPath = (r: Raid) => encounterPath(r, r.encounters[0]);

export interface Route { game?: Game; raid?: Raid; encounter?: Encounter; valid: boolean }

/** Resolves `/games/:game[/raids/:raid[/encounters/:encounter]]` against the catalog. */
export function parseRoute(pathname: string, index: CatalogIndex): Route {
  const parts = pathname.replace(/\/$/, '').split('/').filter(Boolean);
  const [section, gameId, raids, raidId, encounters, encounterId] = parts;
  const game = section === 'games' ? index.game(gameId) : undefined;
  const raid = game && raids === 'raids' ? index.raid(game.id, raidId) : undefined;
  const encounter = encounters === 'encounters' ? index.encounter(raid, encounterId) : undefined;
  const valid = parts.length === 0 || (parts.length === 2 && !!game) || (parts.length === 4 && !!raid) || (parts.length === 6 && !!encounter);
  return { game, raid, encounter, valid };
}
