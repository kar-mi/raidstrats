import type { Validator } from '../Validator';

/** The tag ids each game allows, keyed by game id. */
export type GameRules = Map<string, Set<string>>;

export class GameValidator {
  constructor(private readonly v: Validator) {}

  validate(value: unknown, path = 'games'): GameRules {
    const rules: GameRules = new Map();
    this.v.entries(value, path, true).forEach((game, i) => {
      const p = `${path}[${i}]`;
      this.v.text(game.name, `${p}.name`);
      this.v.optionalText(game.tagline, `${p}.tagline`);
      rules.set(game.id as string, this.tagGroups(game.tagGroups, `${p}.tagGroups`));
    });
    return rules;
  }

  private tagGroups(value: unknown, path: string): Set<string> {
    const tags = new Set<string>();
    this.v.optionalEntries(value, path).forEach((group, gi) => {
      const gp = `${path}[${gi}]`;
      this.v.text(group.name, `${gp}.name`);
      this.v.entries(group.tags, `${gp}.tags`, true).forEach((tag, ti) => {
        this.v.text(tag.name, `${gp}.tags[${ti}].name`);
        const id = tag.id as string;
        if (tags.has(id)) this.v.fail(`${gp}.tags[${ti}].id`, `tag "${id}" is already used in another group`);
        tags.add(id);
      });
    });
    return tags;
  }
}
