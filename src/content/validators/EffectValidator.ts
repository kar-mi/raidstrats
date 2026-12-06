import type { EffectKind } from '../../types';
import { Grid } from '../../lib/animation/Grid';
import type { Obj, Validator } from '../Validator';

export interface ArenaContext { actorIds: Set<string>; grid?: number }

type Check = (effect: Obj, path: string) => void;

export class EffectValidator {
  private readonly checks: Record<EffectKind, Check> = {
    line: (e, p) => {
      this.actor(e.from, `${p}.from`);
      this.actor(e.to, `${p}.to`);
      this.v.optionalDuration(e.castMs, `${p}.castMs`);
      this.v.optionalBoolean(e.extend, `${p}.extend`);
      if (e.result !== undefined) this.v.oneOf(e.result, ['hit', 'miss'], `${p}.result`, 'expected hit or miss');
    },
    puddle: (e, p) => {
      this.target(e.at, `${p}.at`);
      if (e.r !== undefined) this.v.positive(e.r, `${p}.r`);
      if (e.tone !== undefined) this.v.oneOf(e.tone, ['bait', 'safe', 'yellow', 'white', 'dark'], `${p}.tone`, 'expected bait, safe, yellow, white or dark');
      this.v.optionalBoolean(e.steady, `${p}.steady`);
    },
    arrow: (e, p) => {
      this.target(e.from, `${p}.from`);
      this.target(e.to, `${p}.to`);
    },
    tiles: (e, p) => {
      const grid = this.arena.grid;
      if (grid === undefined) return this.v.fail(`${p}.kind`, 'tiles need a grid arena');
      this.v.oneOf(e.tone, ['miss', 'bait', 'safe'], `${p}.tone`, 'expected miss, bait or safe');
      this.v.list(e.cells, `${p}.cells`, true).forEach((cell, i) => {
        if (typeof cell !== 'string' || !new Grid(grid).cellCenter(cell)) this.v.fail(`${p}.cells[${i}]`, 'expected a cell on the grid, like A1');
      });
    },
    orb: (e, p) => {
      this.target(e.at, `${p}.at`);
      if (e.color !== undefined) this.v.oneOf(e.color, ['red', 'blue', 'white', 'dark'], `${p}.color`, 'expected red, blue, white or dark');
      this.v.optionalBoolean(e.eye, `${p}.eye`);
      if (e.order !== undefined) this.v.integer(e.order, `${p}.order`, 1, 9);
    },
    band: (e, p) => {
      this.band(e, p);
      if (e.tone !== undefined) this.v.oneOf(e.tone, ['red', 'purple'], `${p}.tone`, 'expected red or purple');
      this.v.optionalBoolean(e.steady, `${p}.steady`);
    },
    lane: (e, p) => {
      this.target(e.from, `${p}.from`);
      this.target(e.to, `${p}.to`);
      if (e.width !== undefined) this.v.positive(e.width, `${p}.width`);
      this.v.optionalBoolean(e.extend, `${p}.extend`);
    },
    staff: (e, p) => {
      this.target(e.at, `${p}.at`);
      this.v.oneOf(e.color, ['red', 'blue', 'white', 'dark'], `${p}.color`, 'expected red, blue, white or dark');
    },
    lightning: (e, p) => {
      this.band(e, p);
      this.v.oneOf(e.hit, ['line', 'outside'], `${p}.hit`, 'expected line or outside');
      this.v.optionalDuration(e.chargeMs, `${p}.chargeMs`);
    },
    ring: (e, p) => {
      this.point(e.at, `${p}.at`);
      this.v.positive(e.r, `${p}.r`);
      this.v.optionalDuration(e.durMs, `${p}.durMs`);
      this.v.optionalDuration(e.delayMs, `${p}.delayMs`);
      this.purple(e.tone, `${p}.tone`);
    },
    sweep: (e, p) => {
      this.point(e.from, `${p}.from`);
      this.point(e.to, `${p}.to`);
      this.v.optionalList(e.gaps, `${p}.gaps`).forEach((g, i) => this.v.number(g, `${p}.gaps[${i}]`));
      if (e.gapWidth !== undefined) this.v.positive(e.gapWidth, `${p}.gapWidth`);
      this.v.optionalDuration(e.durMs, `${p}.durMs`);
    },
    beam: (e, p) => {
      this.target(e.from, `${p}.from`);
      this.v.number(e.fromDeg, `${p}.fromDeg`);
      if (this.v.number(e.toDeg, `${p}.toDeg`) === e.fromDeg) this.v.fail(`${p}.toDeg`, 'expected a different bearing from fromDeg');
      this.v.optionalDuration(e.durMs, `${p}.durMs`);
    },
    donut: (e, p) => {
      if (this.arena.grid !== undefined) this.v.fail(`${p}.kind`, 'a donut needs a round arena');
      const inner = this.v.positive(e.inner, `${p}.inner`);
      if (e.outer !== undefined && this.v.number(e.outer, `${p}.outer`) <= inner) this.v.fail(`${p}.outer`, 'expected more than inner');
      if (e.at !== undefined) this.point(e.at, `${p}.at`);
      if (e.tone !== undefined) this.v.oneOf(e.tone, ['purple', 'yellow'], `${p}.tone`, 'expected purple or yellow');
    },
    tornado: (e, p) => {
      this.point(e.from, `${p}.from`);
      this.point(e.to, `${p}.to`);
      this.v.optionalDuration(e.durMs, `${p}.durMs`);
    },
    cone: (e, p) => {
      this.target(e.from, `${p}.from`);
      this.target(e.to, `${p}.to`);
      this.v.oneOf(e.stage, ['telegraph', 'strike', 'follow'], `${p}.stage`, 'expected telegraph, strike or follow');
      if (e.tone !== undefined) this.v.oneOf(e.tone, ['red', 'yellow'], `${p}.tone`, 'expected red or yellow');
      if (e.angle !== undefined && this.v.positive(e.angle, `${p}.angle`) > 360) this.v.fail(`${p}.angle`, 'expected at most 360');
      if (e.r !== undefined) this.v.positive(e.r, `${p}.r`);
      if (e.fill !== undefined) {
        const fill = this.v.number(e.fill, `${p}.fill`);
        if (fill < 0 || fill > 1) this.v.fail(`${p}.fill`, 'expected a fraction from 0 to 1');
      }
      this.v.optionalDuration(e.chargeMs, `${p}.chargeMs`);
    },
    slice: (e, p) => {
      this.target(e.from, `${p}.from`);
      this.v.number(e.fromDeg, `${p}.fromDeg`);
      this.v.number(e.toDeg, `${p}.toDeg`);
      if (e.angle !== undefined && this.v.positive(e.angle, `${p}.angle`) > 180) this.v.fail(`${p}.angle`, 'expected at most 180');
    },
    burst: (e, p) => this.target(e.at, `${p}.at`),
    shot: (e, p) => {
      this.target(e.from, `${p}.from`);
      this.target(e.to, `${p}.to`);
    },
  };

  constructor(private readonly v: Validator, private readonly arena: ArenaContext) {}

  validate(value: unknown, path: string): void {
    this.v.optionalList(value, path).forEach((item, i) => {
      const p = `${path}[${i}]`;
      const effect = this.v.object(item, p);
      if (!Object.hasOwn(this.checks, effect.kind as string)) this.v.fail(`${p}.kind`, `expected ${this.kindList()}`);
      this.checks[effect.kind as EffectKind](effect, p);
    });
  }

  actor(value: unknown, path: string): void {
    if (typeof value !== 'string' || !this.arena.actorIds.has(value)) this.v.fail(path, 'unknown actor');
  }

  private purple(value: unknown, path: string): void {
    if (value !== undefined) this.v.oneOf(value, ['purple'], path, 'expected purple');
  }

  private point(value: unknown, path: string): void {
    const o = this.v.object(value, path);
    this.v.number(o.x, `${path}.x`);
    this.v.number(o.y, `${path}.y`);
  }

  /** A strip from `from` to `to` with an optional width. */
  private band(e: Obj, path: string): void {
    this.point(e.from, `${path}.from`);
    this.point(e.to, `${path}.to`);
    if (e.width !== undefined) this.v.positive(e.width, `${path}.width`);
  }

  private target(value: unknown, path: string): void {
    if (typeof value === 'string') this.actor(value, path);
    else this.point(value, path);
  }

  private kindList(): string {
    const kinds = Object.keys(this.checks);
    return `${kinds.slice(0, -1).join(', ')} or ${kinds.at(-1)}`;
  }
}
