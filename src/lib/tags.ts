import type { Game, Tag, TagGroup } from '../types';

/** Selected tag ids per tag group id. A missing or empty group means no constraint. */
export type Filters = Record<string, Set<string>>;

/** Resolves tag ids to their group and display tag, in the game's group order. Unknown ids are skipped. */
export function resolveTags(game: Game, ids: string[] = []): { group: TagGroup; tag: Tag }[] {
  return (game.tagGroups ?? []).flatMap(group => group.tags.filter(t => ids.includes(t.id)).map(tag => ({ group, tag })));
}

export const tagNames = (game: Game, ids?: string[]) => resolveTags(game, ids).map(t => t.tag.name);

/** OR within a group, AND across groups. */
export function matchesFilters(tags: string[] = [], filters: Filters): boolean {
  return Object.values(filters).every(selected => selected.size === 0 || tags.some(t => selected.has(t)));
}

export const hasFilters = (filters: Filters) => Object.values(filters).some(s => s.size > 0);

/** Reads `?type=sanctuary&difficulty=normal,hard`, ignoring unknown groups and tags. */
export function parseFilters(search: string, game: Game): Filters {
  const params = new URLSearchParams(search);
  const filters: Filters = {};
  for (const group of game.tagGroups ?? []) {
    const known = new Set(group.tags.map(t => t.id));
    filters[group.id] = new Set((params.get(group.id) ?? '').split(',').filter(id => known.has(id)));
  }
  return filters;
}

/** Writes filters back into a query string, keeping unrelated parameters. */
export function filtersToSearch(filters: Filters, search = ''): string {
  const params = new URLSearchParams(search);
  for (const [group, selected] of Object.entries(filters)) {
    if (selected.size) params.set(group, [...selected].join(','));
    else params.delete(group);
  }
  const query = params.toString().replaceAll('%2C', ',');
  return query ? `?${query}` : '';
}
