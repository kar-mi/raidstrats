import { RAID_STATUSES } from '../../types';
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
    const game = this.games.get(r.gameId as string);
    if (!game) return this.v.fail(`${path}.gameId`, 'unknown game');
    const key = `${r.gameId}/${r.id}`;
    if (this.seen.has(key)) this.v.fail(path, `duplicate raid ${key}`);
    this.seen.add(key);
    this.v.text(r.name, `${path}.name`);
    this.v.text(r.description, `${path}.description`);
    const status = this.v.oneOf(r.status, RAID_STATUSES, `${path}.status`);
    if (r.published !== undefined) this.v.date(r.published, `${path}.published`);
    else if (status === 'published') this.v.fail(`${path}.published`, 'a published raid needs its YYYY-MM-DD published date');
    if (r.image !== undefined) this.v.asset(r.image, `${path}.image`);
    this.v.optionalText(r.difficulty, `${path}.difficulty`);
    this.v.tags(r.tags, `${path}.tags`, game.tags, 'game');
    const raidTags = new Set((r.tags as string[] | undefined) ?? []);
    if (game.types && [...raidTags].filter(t => game.types!.tags.has(t)).length !== 1) {
      this.v.fail(`${path}.tags`, `a raid needs exactly one ${game.types.name} tag (it starts the raid's URL)`);
    }
    this.v.entries(r.encounters, `${path}.encounters`, true).forEach((e, ei) => {
      const ep = `${path}.encounters[${ei}]`;
      this.v.text(e.name, `${ep}.name`);
      this.v.text(e.subtitle, `${ep}.subtitle`);
      this.v.entries(e.strategies, `${ep}.strategies`, true).forEach((s, si) => this.strategies.validate(s, `${ep}.strategies[${si}]`, raidTags));
    });
  }
}
