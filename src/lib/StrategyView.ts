import type { Attack, Game, MechanicAnimation, Phase, Strategy } from '../types';
import { tagNames } from './tags';

/** DOM ids of a phase's and an attack's sections, and of an animation's figure, shared by the page, its TOC and in-page links. */
export const phaseAnchor = (id: string) => `phase-${id}`;
export const attackAnchor = (id: string) => `attack-${id}`;
export const animationAnchor = (id: string) => `animation-${id}`;

/** One entry in the encounter's table of contents. `id` is the DOM id the entry links to. */
export interface TocEntry { id: string; label: string; children?: TocEntry[] }

const DATE_FORMAT: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };

/**
 * How a strategy is laid out. Strategies with attacks, HP timings or repeating mechanics use the fight layout
 * (basic attacks, repeating mechanics, then the HP timeline); others keep numbered phases.
 */
export class StrategyView {
  readonly attacks: Attack[];
  readonly repeating: Phase[];
  readonly timeline: Phase[];
  readonly fightLayout: boolean;

  constructor(readonly strategy: Strategy) {
    this.attacks = strategy.attacks ?? [];
    this.repeating = strategy.phases.filter(p => p.repeats);
    this.timeline = strategy.phases.filter(p => !p.repeats);
    this.fightLayout = this.attacks.length > 0 || strategy.phases.some(p => p.hp || p.repeats);
  }

  /** Attacks that join the rotation at this timeline entry's single trigger point. */
  unlockedAt(phase: Phase): Attack[] {
    const w = phase.hp?.length === 1 ? phase.hp[0] : undefined;
    return w && w.to === undefined ? this.attacks.filter(a => a.unlocksAt === w.from) : [];
  }

  /** The animation with this id in any of the strategy's phases, e.g. for a `?mechanic=` deep link. */
  animation(id: string): MechanicAnimation | undefined {
    for (const p of this.strategy.phases) {
      const found = p.animations?.find(a => a.id === id);
      if (found) return found;
    }
  }

  /** The page outline, in the order the encounter page renders its sections. */
  get toc(): TocEntry[] {
    const phase = (p: Phase): TocEntry => ({ id: phaseAnchor(p.id), label: p.title });
    const groups: TocEntry[] = [];
    if (this.fightLayout) {
      if (this.attacks.length) groups.push({ id: 'attacks', label: 'Basic attacks', children: this.attacks.map(a => ({ id: attackAnchor(a.id), label: a.name })) });
      if (this.repeating.length) groups.push({ id: 'repeating', label: 'Repeating mechanics', children: this.repeating.map(phase) });
      if (this.timeline.length) groups.push({ id: 'timeline', label: 'Fight timeline', children: this.timeline.map(phase) });
    } else {
      groups.push(...this.strategy.phases.map(phase));
    }
    return [{ id: 'overview', label: 'Overview' }, ...groups, { id: 'resources', label: 'Videos & resources' }];
  }

  /**
   * Every TOC id the scroll spy tracks, in page order, each group before its children. Individual attacks are
   * left out: they sit side by side in a grid, so the spy can't tell same-row cards apart; the group lights up instead.
   */
  get tocIds(): string[] {
    return this.toc.flatMap(e => [e.id, ...(e.id === 'attacks' ? [] : (e.children ?? []).map(c => c.id))]);
  }

  get updated(): string {
    return new Date(`${this.strategy.updated}T00:00:00`).toLocaleDateString('en-US', DATE_FORMAT);
  }

  static label(strategy: Strategy, game: Game): string {
    return [strategy.name, ...tagNames(game, strategy.tags)].join(' · ');
  }
}
