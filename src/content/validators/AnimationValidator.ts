import type { Obj, Validator } from '../Validator';
import { EffectValidator } from './EffectValidator';

const ACTOR_KINDS = ['boss', 'player', 'add', 'crystal', 'orb', 'blade', 'spear'] as const;
const ROLES = ['tank', 'healer', 'dps'] as const;

export class AnimationValidator {
  constructor(private readonly v: Validator) {}

  validateAll(value: unknown, path: string): void {
    this.v.optionalEntries(value, path).forEach((animation, i) => this.validate(animation, `${path}[${i}]`));
  }

  validate(a: Obj, path: string): void {
    this.v.text(a.title, `${path}.title`);
    this.v.text(a.caption, `${path}.caption`);
    if (a.grid !== undefined) this.v.integer(a.grid, `${path}.grid`, 2, 10);
    if (a.radius !== undefined) {
      if (a.grid !== undefined) this.v.fail(`${path}.radius`, 'only a round arena takes a radius');
      else if (this.v.positive(a.radius, `${path}.radius`) > 100) this.v.fail(`${path}.radius`, 'expected at most 100');
    }
    const choices = this.options(a.options, `${path}.options`);
    const actorIds = this.actors(a.actors, `${path}.actors`);
    const stop = new StopValidator(this.v, new EffectValidator(this.v, { actorIds, grid: a.grid as number | undefined }), choices);
    this.v.entries(a.stops, `${path}.stops`, true).forEach((s, i) => {
      if (i === 0 && s.when !== undefined) this.v.fail(`${path}.stops[0].when`, 'the first stop is always shown');
      stop.validate(s, `${path}.stops[${i}]`);
    });
  }

  private options(value: unknown, path: string): Map<string, Set<string>> {
    const choices = new Map<string, Set<string>>();
    this.v.optionalEntries(value, path).forEach((option, i) => {
      const p = `${path}[${i}]`;
      this.v.text(option.label, `${p}.label`);
      const list = this.v.entries(option.choices, `${p}.choices`, true);
      if (list.length < 2) this.v.fail(`${p}.choices`, 'expected at least 2 choices');
      this.v.optionalBoolean(option.shared, `${p}.shared`);
      if (option.shared && list.length !== 2) this.v.fail(`${p}.choices`, 'a shared switch has exactly 2 choices');
      list.forEach((c, ci) => this.v.text(c.label, `${p}.choices[${ci}].label`));
      if (option.when !== undefined) {
        const when = this.v.object(option.when, `${p}.when`);
        if (!Object.keys(when).length) this.v.fail(`${p}.when`, 'expected at least one option');
        for (const [id, choice] of Object.entries(when)) {
          if (!choices.get(id)?.has(choice as string)) this.v.fail(`${p}.when.${id}`, 'expected an earlier option and one of its choices');
        }
      }
      choices.set(option.id as string, new Set(list.map(c => c.id as string)));
    });
    return choices;
  }

  private actors(value: unknown, path: string): Set<string> {
    const actors = this.v.entries(value, path, true);
    actors.forEach((actor, i) => {
      const p = `${path}[${i}]`;
      this.v.text(actor.label, `${p}.label`);
      this.v.oneOf(actor.kind, ACTOR_KINDS, `${p}.kind`, 'expected boss, player, add, crystal, orb, blade or spear');
      if (actor.role !== undefined) this.v.oneOf(actor.role, ROLES, `${p}.role`, 'expected tank, healer or dps');
      this.v.optionalBoolean(actor.small, `${p}.small`);
      this.v.optionalBoolean(actor.large, `${p}.large`);
    });
    return new Set(actors.map(a => a.id as string));
  }
}

class StopValidator {
  constructor(private readonly v: Validator, private readonly effects: EffectValidator, private readonly choices: Map<string, Set<string>>) {}

  validate(stop: Obj, path: string): void {
    this.v.shortId(stop.id, `${path}.id`);
    this.v.text(stop.label, `${path}.label`);
    this.v.text(stop.caption, `${path}.caption`);
    if (stop.when !== undefined) this.when(stop.when, `${path}.when`);
    this.v.optionalDuration(stop.moveMs, `${path}.moveMs`);
    this.v.optionalDuration(stop.holdMs, `${path}.holdMs`);
    if (stop.cast !== undefined) this.cast(stop.cast, `${path}.cast`);
    this.layer(stop, path);
    this.v.optionalList(stop.cases, `${path}.cases`).forEach((c, i) => this.case(c, `${path}.cases[${i}]`));
    if (stop.variants !== undefined) this.variants(stop.variants, `${path}.variants`);
  }

  private cast(value: unknown, path: string): void {
    const c = this.v.object(value, path);
    this.v.text(c.label, `${path}.label`);
    this.effects.actor(c.under, `${path}.under`);
    this.v.optionalBoolean(c.above, `${path}.above`);
    const total = this.v.positive(c.totalS, `${path}.totalS`);
    for (const key of ['fromS', 'toS']) {
      const s = this.v.number(c[key], `${path}.${key}`);
      if (s < 0 || s > total) this.v.fail(`${path}.${key}`, 'expected from 0 to totalS');
    }
  }

  private layer(o: Obj, path: string): void {
    this.states(o.actors, `${path}.actors`);
    this.effects.validate(o.effects, `${path}.effects`);
  }

  private case(value: unknown, path: string): void {
    const c = this.v.object(value, path);
    this.when(c.when, `${path}.when`);
    this.v.optionalText(c.caption, `${path}.caption`);
    this.layer(c, path);
  }

  /** A `when` names at least one option, each with one of its choices. */
  private when(value: unknown, path: string): void {
    const when = this.v.object(value, path);
    if (!Object.keys(when).length) this.v.fail(path, 'expected at least one option');
    for (const [option, choice] of Object.entries(when)) {
      if (!this.choices.get(option)?.has(choice as string)) this.v.fail(`${path}.${option}`, 'unknown option or choice');
    }
  }

  private variants(value: unknown, path: string): void {
    const variants = this.v.entries(value, path);
    if (variants.length < 2) this.v.fail(path, 'expected at least 2 variants');
    variants.forEach((variant, i) => {
      const p = `${path}[${i}]`;
      this.v.shortId(variant.id, `${p}.id`);
      this.v.text(variant.label, `${p}.label`);
      this.v.text(variant.caption, `${p}.caption`);
      this.layer(variant, p);
    });
  }

  private states(value: unknown, path: string): void {
    if (value === undefined) return;
    for (const [id, state] of Object.entries(this.v.object(value, path))) {
      const p = `${path}.${id}`;
      this.effects.actor(id, p);
      const s = this.v.object(state, p);
      for (const axis of ['x', 'y']) if (s[axis] !== undefined) this.v.number(s[axis], `${p}.${axis}`);
      for (const flag of ['hidden', 'dead', 'cracked', 'invuln']) this.v.optionalBoolean(s[flag], `${p}.${flag}`);
      if (s.facing !== undefined && s.facing !== null) this.v.number(s.facing, `${p}.facing`);
      if (s.marker !== undefined && s.marker !== null && s.marker !== 'eye') this.v.fail(`${p}.marker`, 'expected eye or null');
      if (s.color !== undefined && s.color !== null) this.v.oneOf(s.color, ['red', 'blue', 'white', 'dark'], `${p}.color`, 'expected red, blue, white, dark or null');
    }
  }
}
