import type { ActorState, AnimCast, AnimEffect, MechanicAnimation, PlayerColor } from '../../types';

export interface FullState { x: number; y: number; hidden: boolean; dead: boolean; marker?: 'eye'; color?: PlayerColor; cracked?: boolean; invuln?: boolean; facing?: number }
export type ActorStates = Record<string, FullState>;
export type Choices = Record<string, string>;

export interface Frame {
  /** "1", "2a", "2b", ... */
  key: string;
  stopIndex: number;
  variantId?: string;
  /** True for frames on the autoplay path (stops without variants, and the first variant of the others). */
  main: boolean;
  actors: ActorStates;
  effects: AnimEffect[];
  caption: string;
  moveMs: number;
  holdMs: number;
  cast?: AnimCast;
}

const DEFAULT_MOVE_MS = 1200;
const DEFAULT_HOLD_MS = 1800;
const blank = (): FullState => ({ x: 0, y: 0, hidden: false, dead: false });

function applyStates(state: ActorStates, changes: Record<string, ActorState> = {}): ActorStates {
  const next: ActorStates = {};
  for (const id in state) next[id] = { ...state[id] };
  for (const id in changes) {
    const change = changes[id];
    const s = next[id] ?? blank();
    if (change.x !== undefined) s.x = change.x;
    if (change.y !== undefined) s.y = change.y;
    if (change.hidden !== undefined) s.hidden = change.hidden;
    if (change.dead !== undefined) s.dead = change.dead;
    if (change.cracked !== undefined) s.cracked = change.cracked;
    if (change.invuln !== undefined) s.invuln = change.invuln;
    if (change.facing === null) delete s.facing;
    else if (change.facing !== undefined) s.facing = change.facing;
    if ('marker' in change) {
      if (change.marker) s.marker = change.marker;
      else delete s.marker;
    }
    if ('color' in change) {
      if (change.color) s.color = change.color;
      else delete s.color;
    }
    next[id] = s;
  }
  return next;
}

/** Flattens an animation's stops, cases and variants into frames. */
export class FrameResolver {
  constructor(readonly animation: MechanicAnimation) {}

  /** The selected choice for every option: the given ones where valid, otherwise each option's first choice. */
  choices(given: Choices = {}): Choices {
    const out: Choices = {};
    for (const o of this.animation.options ?? []) out[o.id] = o.choices.some(c => c.id === given[o.id]) ? given[o.id] : o.choices[0].id;
    return out;
  }

  /** State carries over from stop to stop; the main path continues from the first variant. */
  frames(given: Choices = {}): Frame[] {
    const choices = this.choices(given);
    let carry: ActorStates = {};
    for (const a of this.animation.actors) carry[a.id] = blank();
    const frames: Frame[] = [];
    this.animation.stops.forEach((stop, stopIndex) => {
      let actors = applyStates(carry, stop.actors);
      let effects = stop.effects ?? [];
      let caption = stop.caption;
      for (const c of stop.cases ?? []) {
        if (!Object.entries(c.when).every(([option, choice]) => choices[option] === choice)) continue;
        actors = applyStates(actors, c.actors);
        effects = [...effects, ...(c.effects ?? [])];
        if (c.caption) caption = `${caption} ${c.caption}`;
      }
      const timing = { moveMs: stop.moveMs ?? DEFAULT_MOVE_MS, holdMs: stop.holdMs ?? DEFAULT_HOLD_MS, cast: stop.cast };
      if (!stop.variants?.length) {
        frames.push({ key: stop.id, stopIndex, main: true, actors, effects, caption, ...timing });
        carry = actors;
        return;
      }
      stop.variants.forEach((v, i) => {
        const variantActors = applyStates(actors, v.actors);
        frames.push({ key: stop.id + v.id, stopIndex, variantId: v.id, main: i === 0, actors: variantActors, effects: [...effects, ...(v.effects ?? [])], caption: `${caption} ${v.caption}`, ...timing });
        if (i === 0) carry = variantActors;
      });
    });
    return frames;
  }

  title(frame: Frame): string {
    return `${frame.key}. ${this.animation.stops[frame.stopIndex].label}`;
  }

  /** Every distinct caption across all frames and option combinations. */
  allCaptions(): { title: string; text: string }[] {
    let combos: Choices[] = [{}];
    for (const o of this.animation.options ?? []) combos = combos.flatMap(c => o.choices.map(ch => ({ ...c, [o.id]: ch.id })));
    const seen = new Map<string, { title: string; text: string }>();
    for (const c of combos) for (const f of this.frames(c)) seen.set(`${f.key}|${f.caption}`, { title: this.title(f), text: f.caption });
    return [...seen.values()];
  }
}
