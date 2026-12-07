import type { Validator } from '../Validator';
import type { GameRules } from './GameValidator';
import { StrategyValidator } from './StrategyValidator';

export class RaidValidator {
  private readonly strategies: StrategyValidator;
  private readonly seen = new Set<string>();

  constructor(private readonly v: Validator, private readonly games: GameRules) {
    this.strategies = new StrategyValidator(v);
  }

  validate(value: unknown, path: string): void {
    const r = this.v.object(value, path);
    this.v.slug(r.id, `${path}.id`);
    const gameTags = this.games.get(r.gameId as string);
    if (!gameTags) return this.v.fail(`${path}.gameId`, 'unknown game');
    const key = `${r.gameId}/${r.id}`;
    if (this.seen.has(key)) this.v.fail(path, `duplicate raid ${key}`);
    this.seen.add(key);
    this.v.text(r.name, `${path}.name`);
    this.v.text(r.description, `${path}.description`);
    const status = this.v.oneOf(r.status, ['draft', 'published'] as const, `${path}.status`, 'expected "draft" or "published"');
    if (r.published !== undefined) this.v.date(r.published, `${path}.published`);
    else if (status === 'published') this.v.fail(`${path}.published`, 'a published raid needs its YYYY-MM-DD published date');
    if (r.image !== undefined) this.v.asset(r.image, `${path}.image`);
    this.v.optionalText(r.difficulty, `${path}.difficulty`);
    this.v.tags(r.tags, `${path}.tags`, gameTags, 'game');
    const raidTags = new Set((r.tags as string[] | undefined) ?? []);
    this.v.entries(r.encounters, `${path}.encounters`, true).forEach((e, ei) => {
      const ep = `${path}.encounters[${ei}]`;
      this.v.text(e.name, `${ep}.name`);
      this.v.text(e.subtitle, `${ep}.subtitle`);
      this.v.entries(e.strategies, `${ep}.strategies`, true).forEach((s, si) => this.strategies.validate(s, `${ep}.strategies[${si}]`, raidTags));
    });
  }
}
