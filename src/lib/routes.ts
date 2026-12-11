import type { Encounter, Game, Raid } from '../types';
import type { CatalogIndex } from './CatalogIndex';

/** The game this site serves. Each game gets its own subdomain, so paths never name the game. */
export const HOME_GAME_ID = 'aion-2';
/** The game for the current site. The one place to map subdomains to games once there is more than one. */
export const siteGameId = (_hostname?: string) => HOME_GAME_ID;
/** The catalog JSON the app loads: written by `bun run build`, served live by the dev server. */
export const LIBRARY_PATH = '/library.json';

/** A game's raid library: the site root, since each game has its own subdomain. */
export const gamePath = (_gameId?: string) => '/';
/** A raid's URL starts with its type tag (the game's first tag group), e.g. `/sanctuary/ludra`. */
export const raidPath = (r: Raid) => `/${r.type}/${r.id}`;
export const encounterPath = (r: Raid, e: Encounter) => `${raidPath(r)}/${e.id}`;
/** Where a raid link goes: its first encounter. Raids have no page of their own; the encounter rail lists the rest. */
export const raidEntryPath = (r: Raid) => encounterPath(r, r.encounters[0]);
/** A bare type URL (`/sanctuary`) shows the library filtered to that type. */
export const typePath = (game: Game, type: string) => `${gamePath()}?${new URLSearchParams({ [game.tagGroups![0].id]: type })}`;

export interface Route { game?: Game; raid?: Raid; encounter?: Encounter; type?: string; valid: boolean }

const segments = (pathname: string) => pathname.replace(/\/$/, '').split('/').filter(Boolean);

/** Resolves `/[:type[/:raid[/:encounter]]]` against the site's game. */
export function parseRoute(pathname: string, index: CatalogIndex, gameId = siteGameId()): Route {
  const parts = segments(pathname);
  const [type, raidId, encounterId] = parts;
  const game = index.game(gameId);
  const knownType = game && type !== undefined && index.raidTypes(game.id).includes(type) ? type : undefined;
  const raid = knownType && raidId !== undefined ? index.raidOfType(game!.id, knownType, raidId) : undefined;
  const encounter = encounterId !== undefined ? index.encounter(raid, encounterId) : undefined;
  const valid = !!game && (parts.length === 0 || (parts.length === 1 && !!knownType) || (parts.length === 2 && !!raid) || (parts.length === 3 && !!encounter));
  return { game, raid, encounter, type: knownType, valid };
}

/**
 * The current path for an old `/games/:game[/raids/:raid[/encounters/:encounter]]` link, or undefined when
 * `pathname` is not one. Unknown raids or encounters fall back to the deepest part that still exists.
 */
export function legacyRedirect(pathname: string, index: CatalogIndex): string | undefined {
  const [section, gameId, , raidId, , encounterId] = segments(pathname);
  if (section !== 'games') return undefined;
  const raid = index.raid(gameId ?? siteGameId(), raidId);
  if (!raid) return gamePath();
  const encounter = index.encounter(raid, encounterId);
  return encounter ? encounterPath(raid, encounter) : raidPath(raid);
}
