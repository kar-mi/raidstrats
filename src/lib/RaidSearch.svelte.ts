import type { Game, Raid } from '../types';
import { hasFilters, matchesFilters, parseFilters, type Filters } from './tags';

/** Text search plus tag filters over one game's raids. */
export class RaidSearch {
  #raids: Raid[];
  #onfilter: (filters: Filters) => void;

  text = $state('');
  filters = $state.raw<Filters>({});

  readonly term = $derived.by(() => this.text.trim().toLowerCase());
  readonly filtering = $derived.by(() => hasFilters(this.filters));
  readonly results = $derived.by(() => this.#raids.filter(r => matchesFilters(r.tags, this.filters) && RaidSearch.haystack(r).includes(this.term)));

  constructor(raids: Raid[], game: Game, search: string, onfilter: (filters: Filters) => void) {
    this.#raids = raids;
    this.#onfilter = onfilter;
    this.filters = parseFilters(search, game);
  }

  toggle(groupId: string, tagId: string): void {
    this.#setFilters({ ...this.filters, [groupId]: this.filters[groupId] === tagId ? null : tagId });
  }

  clearFilters(): void {
    this.#setFilters(Object.fromEntries(Object.keys(this.filters).map(k => [k, null])));
  }

  clearAll(): void {
    this.text = '';
    this.clearFilters();
  }

  #setFilters(next: Filters): void {
    this.filters = next;
    this.#onfilter(next);
  }

  private static haystack(raid: Raid): string {
    return `${raid.name} ${raid.encounters.map(e => e.name).join(' ')}`.toLowerCase();
  }
}
