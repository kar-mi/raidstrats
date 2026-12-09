import type { Obj, Validator } from '../Validator';
import { AnimationValidator } from './AnimationValidator';

export class StrategyValidator {
  private readonly animations: AnimationValidator;

  constructor(private readonly v: Validator) {
    this.animations = new AnimationValidator(v);
  }

  validate(s: Obj, path: string, raidTags: Set<string>): void {
    this.v.text(s.name, `${path}.name`);
    this.v.text(s.overview, `${path}.overview`);
    this.v.date(s.updated, `${path}.updated`);
    this.v.list(s.reminders, `${path}.reminders`).forEach((r, i) => this.v.text(r, `${path}.reminders[${i}]`));
    /** A fight made only of basic attacks has no phases. */
    const hasAttacks = Array.isArray(s.attacks) && s.attacks.length > 0;
    const phases = this.v.entries(s.phases, `${path}.phases`, !hasAttacks);
    phases.forEach((phase, i) => this.phase(phase, `${path}.phases[${i}]`, raidTags));
    this.v.optionalEntries(s.attacks, `${path}.attacks`).forEach((attack, i) => this.attack(attack, `${path}.attacks[${i}]`, raidTags));
    this.v.diagrams(s.diagrams, `${path}.diagrams`);
    this.v.tags(s.tags, `${path}.tags`, raidTags, 'raid');
    const phaseIds = new Set(phases.map(p => p.id));
    phases.forEach((phase, i) => this.v.optionalList(phase.related, `${path}.phases[${i}].related`).forEach((id, ri) => {
      if (typeof id !== 'string' || !phaseIds.has(id) || id === phase.id) this.v.fail(`${path}.phases[${i}].related[${ri}]`, 'expected the id of another phase in this strategy');
    }));
    this.v.optionalList(s.videos, `${path}.videos`).forEach((video, i) => this.video(video, `${path}.videos[${i}]`, phaseIds));
    this.v.optionalList(s.boards, `${path}.boards`).forEach((board, i) => this.link(board, `${path}.boards[${i}]`));
  }

  private phase(p: Obj, path: string, raidTags: Set<string>): void {
    this.v.text(p.title, `${path}.title`);
    this.v.text(p.summary, `${path}.summary`);
    if (p.steps !== undefined) this.v.list(p.steps, `${path}.steps`, true).forEach((step, i) => this.v.text(step, `${path}.steps[${i}]`));
    this.v.diagrams(p.diagrams, `${path}.diagrams`);
    this.animations.validateAll(p.animations, `${path}.animations`);
    if (p.hp !== undefined) this.v.list(p.hp, `${path}.hp`, true).forEach((w, i) => this.hpWindow(w, `${path}.hp[${i}]`));
    this.v.optionalBoolean(p.hpApprox, `${path}.hpApprox`);
    this.v.optionalBoolean(p.repeats, `${path}.repeats`);
    this.tagged(p, path, raidTags);
    this.v.optionalList(p.roleNotes, `${path}.roleNotes`).forEach((note, i) => {
      const n = this.v.object(note, `${path}.roleNotes[${i}]`);
      this.v.text(n.role, `${path}.roleNotes[${i}].role`);
      this.v.text(n.text, `${path}.roleNotes[${i}].text`);
    });
  }

  private hpWindow(value: unknown, path: string): void {
    const w = this.v.object(value, path);
    const from = this.v.percent(w.from, `${path}.from`);
    if (w.to !== undefined && this.v.percent(w.to, `${path}.to`) >= from) this.v.fail(`${path}.to`, 'expected a lower percentage than from');
  }

  private attack(a: Obj, path: string, raidTags: Set<string>): void {
    this.v.text(a.name, `${path}.name`);
    this.v.text(a.description, `${path}.description`);
    this.v.optionalText(a.target, `${path}.target`);
    if (a.unlocksAt !== undefined) this.v.percent(a.unlocksAt, `${path}.unlocksAt`);
    if (a.phase !== undefined && !Number.isInteger(this.v.positive(a.phase, `${path}.phase`))) this.v.fail(`${path}.phase`, 'expected a whole number');
    this.v.diagrams(a.diagrams, `${path}.diagrams`);
    this.tagged(a, path, raidTags);
  }

  /** A mechanic's own difficulty tags and per-difficulty variants, both limited to the raid's tags. */
  private tagged(m: Obj, path: string, raidTags: Set<string>): void {
    this.v.tags(m.tags, `${path}.tags`, raidTags, 'raid');
    this.v.optionalList(m.variants, `${path}.variants`).forEach((value, i) => {
      const vp = `${path}.variants[${i}]`;
      const variant = this.v.object(value, vp);
      this.v.tags([variant.tag], `${vp}.tag`, raidTags, 'raid');
      this.v.text(variant.text, `${vp}.text`);
    });
  }

  private video(value: unknown, path: string, phaseIds: Set<unknown>): void {
    const video = this.link(value, path);
    if (video.phaseId !== undefined && !phaseIds.has(video.phaseId)) this.v.fail(`${path}.phaseId`, 'unknown phase');
  }

  private link(value: unknown, path: string): Obj {
    const link = this.v.object(value, path);
    this.v.text(link.title, `${path}.title`);
    this.v.httpsUrl(link.url, `${path}.url`);
    return link;
  }
}
