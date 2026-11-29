import type { Attack, Game, Phase, Strategy } from '../types';
import { tagNames } from './tags';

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

  get updated(): string {
    return new Date(`${this.strategy.updated}T00:00:00`).toLocaleDateString('en-US', DATE_FORMAT);
  }

  static label(strategy: Strategy, game: Game): string {
    return [strategy.name, ...tagNames(game, strategy.tags)].join(' · ');
  }
}
