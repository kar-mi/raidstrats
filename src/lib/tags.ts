import type { Game, Tag, TagGroup } from '../types';

/** The selected tag id per tag group id, at most one per group. A missing or null group means no constraint. */
export type Filters = Record<string, string | null>;

/** Resolves tag ids to their group and display tag, in the game's group order. Unknown ids are skipped. */
export function resolveTags(game: Game, ids: string[] = []): { group: TagGroup; tag: Tag }[] {
  return (game.tagGroups ?? []).flatMap(group => group.tags.filter(t => ids.includes(t.id)).map(tag => ({ group, tag })));
}

export const tagNames = (game: Game, ids?: string[]) => resolveTags(game, ids).map(t => t.tag.name);

/** A raid must carry the selected tag of every group that has one. */
export function matchesFilters(tags: string[] = [], filters: Filters): boolean {
  return Object.values(filters).every(selected => !selected || tags.includes(selected));
}

export const hasFilters = (filters: Filters) => Object.values(filters).some(Boolean);

/** Reads `?type=sanctuary&difficulty=hard`, ignoring unknown groups and tags. Of a comma list, the first known tag wins. */
export function parseFilters(search: string, game: Game): Filters {
  const params = new URLSearchParams(search);
  const filters: Filters = {};
  for (const group of game.tagGroups ?? []) {
    const known = new Set(group.tags.map(t => t.id));
    filters[group.id] = (params.get(group.id) ?? '').split(',').find(id => known.has(id)) ?? null;
  }
  return filters;
}

/** Writes filters back into a query string, keeping unrelated parameters. */
export function filtersToSearch(filters: Filters, search = ''): string {
  const params = new URLSearchParams(search);
  for (const [group, selected] of Object.entries(filters)) {
    if (selected) params.set(group, selected);
    else params.delete(group);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}
