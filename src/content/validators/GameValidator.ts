import type { Validator } from '../Validator';

/** What each game allows, keyed by game id: its tag ids, and the type tags (first group) one of which starts every raid URL. */
export interface GameRule { tags: Set<string>; types?: { name: string; tags: Set<string> } }
export type GameRules = Map<string, GameRule>;

/** Top-level paths the app already uses (static assets, old `/games/…` links); a type tag with one of these names would clash. */
const RESERVED_PATHS = new Set(['assets', 'games']);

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

  private tagGroups(value: unknown, path: string): GameRule {
    const tags = new Set<string>();
    let types: GameRule['types'];
    this.v.optionalEntries(value, path).forEach((group, gi) => {
      const gp = `${path}[${gi}]`;
      this.v.text(group.name, `${gp}.name`);
      this.v.entries(group.tags, `${gp}.tags`, true).forEach((tag, ti) => {
        this.v.text(tag.name, `${gp}.tags[${ti}].name`);
        const id = tag.id as string;
        if (tags.has(id)) this.v.fail(`${gp}.tags[${ti}].id`, `tag "${id}" is already used in another group`);
        tags.add(id);
        if (gi === 0 && RESERVED_PATHS.has(id)) this.v.fail(`${gp}.tags[${ti}].id`, `"${id}" is a reserved URL path and cannot be a type tag`);
      });
      if (gi === 0) types = { name: group.name as string, tags: new Set((group.tags as { id: string }[]).map(t => t.id)) };
    });
    return { tags, types };
  }
}
