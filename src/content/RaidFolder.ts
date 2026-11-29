import { basename, resolve } from 'node:path';
import type { Encounter, MechanicAnimation, Raid } from '../types';
import { toPosix } from '../fs/toPosix';
import { Validator, type Obj } from './Validator';

/**
 * A raid on disk: `raid.json`, one file per encounter under `encounters/`,
 * and one file per animation under `animations/`, referenced from phases by id.
 */
export class RaidFolder {
  private readonly v = new Validator();

  constructor(private readonly contentDir: string, readonly path: string) {}

  async read(): Promise<Raid> {
    const raid = this.v.object(await this.json('raid.json'), this.label('raid.json'));
    const ids = this.v.list(raid.encounters, `${this.label('raid.json')}: encounters`, true)
      .map((id, i) => this.v.slug(id, `${this.label('raid.json')}: encounters[${i}]`));
    this.expectFiles('encounters', ids, 'listed in raid.json');
    const animations = await this.animations();
    const used = new Set<string>();
    const encounters = await Promise.all(ids.map(async id => {
      const file = `encounters/${id}.json`;
      const encounter = this.v.object(await this.json(file), this.label(file));
      this.linkAnimations(encounter, animations, used, file);
      return encounter as unknown as Encounter;
    }));
    const unused = [...animations.keys()].filter(id => !used.has(id));
    if (unused.length) this.v.fail(this.label(`animations/${unused[0]}.json`), 'not used by any phase');
    return { ...raid, encounters } as Raid;
  }

  private async animations(): Promise<Map<string, MechanicAnimation>> {
    const map = new Map<string, MechanicAnimation>();
    for (const file of this.files('animations')) {
      const id = basename(file, '.json');
      const animation = this.v.object(await this.json(file), this.label(file));
      if (animation.id !== id) this.v.fail(`${this.label(file)}: id`, `expected "${id}" to match the file name`);
      map.set(id, animation as unknown as MechanicAnimation);
    }
    return map;
  }

  private linkAnimations(encounter: Obj, animations: Map<string, MechanicAnimation>, used: Set<string>, file: string): void {
    const strategies = Array.isArray(encounter.strategies) ? encounter.strategies : [];
    strategies.forEach((strategy: Obj, si) => {
      const phases = Array.isArray(strategy?.phases) ? strategy.phases : [];
      phases.forEach((phase: Obj, pi) => {
        if (!Array.isArray(phase?.animations)) return;
        phase.animations = phase.animations.map((id: unknown, ai: number) => {
          const path = `${this.label(file)}: strategies[${si}].phases[${pi}].animations[${ai}]`;
          const animation = typeof id === 'string' ? animations.get(id) : undefined;
          if (!animation) this.v.fail(path, `unknown animation ${JSON.stringify(id)}, expected a file in animations/`);
          used.add(id as string);
          return animation;
        });
      });
    });
  }

  private files(dir: string): string[] {
    return [...new Bun.Glob(`${dir}/*.json`).scanSync({ cwd: resolve(this.contentDir, this.path) })].map(toPosix).sort();
  }

  private expectFiles(dir: string, ids: string[], reason: string): void {
    const extra = this.files(dir).find(f => !ids.includes(basename(f, '.json')));
    if (extra) this.v.fail(this.label(extra), `not ${reason}`);
  }

  private async json(file: string): Promise<unknown> {
    try { return await Bun.file(resolve(this.contentDir, this.path, file)).json(); }
    catch (e) { throw new Error(`${this.label(file)}: ${e instanceof Error ? e.message : e}`); }
  }

  private label(file: string): string {
    return `${this.path}/${file}`;
  }
}
