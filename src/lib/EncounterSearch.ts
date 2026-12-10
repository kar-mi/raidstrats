import type { Raid } from '../types';
import { encounterPath } from './routes';
import { attackAnchor, phaseAnchor } from './StrategyView';

export type SearchKind = 'encounter' | 'mechanic' | 'attack';

/** One thing the encounter search can jump to. `context` says where it lives, e.g. "Ludra · Ketu". */
export interface SearchEntry { kind: SearchKind; title: string; context: string; href: string; raidId: string; text: string }

const normalize = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

/**
 * Client-side search over a game's raids: encounters, mechanics (phases) and basic attacks.
 * Everything comes from the catalog the app already loaded, so it works on any static host.
 */
export class EncounterSearch {
  readonly entries: SearchEntry[];

  constructor(raids: Raid[]) {
    this.entries = raids.flatMap(EncounterSearch.entriesFor);
  }

  /**
   * Entries matching every word of `query`, best first: title matches beat body matches, and entries in
   * `preferRaidId` (the raid being read) win ties.
   */
  search(query: string, preferRaidId?: string, limit = 8): SearchEntry[] {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const scored: { entry: SearchEntry; score: number }[] = [];
    for (const entry of this.entries) {
      const title = normalize(entry.title);
      const context = normalize(entry.context);
      const text = normalize(entry.text);
      let score = 0;
      for (const w of words) {
        if (title.startsWith(w)) score += 6;
        else if (title.split(/[^a-z0-9]+/).some(t => t.startsWith(w))) score += 5;
        else if (title.includes(w)) score += 4;
        else if (context.includes(w)) score += 2;
        else if (text.includes(w)) score += 1;
        else { score = -1; break; }
      }
      if (score < 0) continue;
      if (entry.kind === 'encounter') score += 1;
      if (entry.raidId === preferRaidId) score += .5;
      scored.push({ entry, score });
    }
    // Array.prototype.sort is stable, so equal scores keep catalog order.
    return scored.sort((a, b) => b.score - a.score).slice(0, limit).map(s => s.entry);
  }

  private static entriesFor(raid: Raid): SearchEntry[] {
    const out: SearchEntry[] = [];
    for (const encounter of raid.encounters) {
      const base = encounterPath(raid, encounter);
      out.push({ kind: 'encounter', title: encounter.name, context: raid.name, href: base, raidId: raid.id, text: `${encounter.subtitle} ${raid.name}` });
      const seen = new Set<string>();
      encounter.strategies.forEach((strategy, i) => {
        // The first strategy is the default, so its links need no ?strategy=.
        const page = i === 0 ? base : `${base}?strategy=${encodeURIComponent(strategy.id)}`;
        const context = encounter.strategies.length > 1 && i > 0 ? `${raid.name} · ${encounter.name} · ${strategy.name}` : `${raid.name} · ${encounter.name}`;
        const add = (kind: SearchKind, anchor: string, title: string, text: string) => {
          // Strategies often share a mechanic; list it once, under the first strategy that has it.
          const key = `${kind}:${normalize(title)}`;
          if (seen.has(key)) return;
          seen.add(key);
          out.push({ kind, title, context, href: `${page}#${anchor}`, raidId: raid.id, text });
        };
        for (const a of strategy.attacks ?? []) add('attack', attackAnchor(a.id), a.name, `${a.description} ${a.target ?? ''}`);
        for (const p of strategy.phases) add('mechanic', phaseAnchor(p.id), p.title, `${p.summary} ${(p.steps ?? []).join(' ')}`);
      });
    }
    return out;
  }
}
