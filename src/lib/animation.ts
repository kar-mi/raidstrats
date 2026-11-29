import type { ActorState, AnimEffect, MechanicAnimation } from '../types';

export interface FullState { x: number; y: number; hidden: boolean; dead: boolean; marker?: 'eye' }
export interface Frame {
  /** "1", "2a", "2b", ... */
  key: string; stopIndex: number; variantId?: string;
  /** True for frames on the autoplay path (stops without variants, and the first variant of the others). */
  main: boolean;
  actors: Record<string, FullState>; effects: AnimEffect[]; caption: string; moveMs: number; holdMs: number;
}

/** Half the width of a grid arena, in arena units. */
export const GRID_HALF = 84;
/** Center of a grid cell such as "B3" (column letter west→east, row number north→south), or null if it isn't on an N×N grid. */
export function cellCenter(cell: string, n: number): { x: number; y: number } | null {
  const m = /^([A-Z])([1-9][0-9]?)$/.exec(cell); if (!m) return null;
  const col = m[1].charCodeAt(0) - 65, row = Number(m[2]) - 1;
  if (col >= n || row >= n) return null;
  const size = (GRID_HALF * 2) / n;
  return { x: -GRID_HALF + size * (col + 0.5), y: -GRID_HALF + size * (row + 0.5) };
}

const apply =(state: Record<string, FullState>, changes?: Record<string, ActorState>) => {
  const next: Record<string, FullState> = {};
  for (const id in state) next[id] = { ...state[id] };
  for (const id in changes ?? {}) {
    const c = changes![id]; const s = next[id] ?? { x: 0, y: 0, hidden: false, dead: false };
    if (c.x !== undefined) s.x = c.x; if (c.y !== undefined) s.y = c.y;
    if (c.hidden !== undefined) s.hidden = c.hidden; if (c.dead !== undefined) s.dead = c.dead;
    if ('marker' in c) { if (c.marker) s.marker = c.marker; else delete s.marker; }
    next[id] = s;
  }
  return next;
};

/** The selected choice for every option: the given ones where valid, otherwise each option's first choice. */
export function resolveChoices(animation: MechanicAnimation, given: Record<string, string> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const o of animation.options ?? []) out[o.id] = o.choices.some(c => c.id === given[o.id]) ? given[o.id] : o.choices[0].id;
  return out;
}

/** Flattens an animation into frames for the selected options. State carries over from stop to stop; the main path continues from the first variant. */
export function resolveFrames(animation: MechanicAnimation, given: Record<string, string> = {}): Frame[] {
  const choices = resolveChoices(animation, given);
  let carry: Record<string, FullState> = {};
  for (const a of animation.actors) carry[a.id] = { x: 0, y: 0, hidden: false, dead: false };
  const frames: Frame[] = [];
  animation.stops.forEach((stop, stopIndex) => {
    let base = apply(carry, stop.actors);
    let effects = stop.effects ?? [], caption = stop.caption;
    for (const c of stop.cases ?? []) {
      if (!Object.entries(c.when).every(([k, v]) => choices[k] === v)) continue;
      base = apply(base, c.actors); effects = [...effects, ...(c.effects ?? [])]; if (c.caption) caption = `${caption} ${c.caption}`;
    }
    const moveMs = stop.moveMs ?? 1200, holdMs = stop.holdMs ?? 1800;
    if (!stop.variants?.length) {
      frames.push({ key: stop.id, stopIndex, main: true, actors: base, effects, caption, moveMs, holdMs });
      carry = base; return;
    }
    stop.variants.forEach((v, i) => {
      const actors = apply(base, v.actors);
      frames.push({ key: stop.id + v.id, stopIndex, variantId: v.id, main: i === 0, actors, effects: [...effects, ...(v.effects ?? [])], caption: `${caption} ${v.caption}`, moveMs, holdMs });
      if (i === 0) carry = actors;
    });
  });
  return frames;
}
