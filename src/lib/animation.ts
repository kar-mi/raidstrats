import type { ActorState, AnimEffect, MechanicAnimation } from '../types';

export interface FullState { x: number; y: number; hidden: boolean; dead: boolean; marker?: 'eye' }
export interface Frame {
  /** "1", "2a", "2b", ... */
  key: string; stopIndex: number; variantId?: string;
  /** True for frames on the autoplay path (stops without variants, and the first variant of the others). */
  main: boolean;
  actors: Record<string, FullState>; effects: AnimEffect[]; caption: string; moveMs: number; holdMs: number;
}

const apply = (state: Record<string, FullState>, changes?: Record<string, ActorState>) => {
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

/** Flattens an animation into frames. State carries over from stop to stop; the main path continues from the first variant. */
export function resolveFrames(animation: MechanicAnimation): Frame[] {
  let carry: Record<string, FullState> = {};
  for (const a of animation.actors) carry[a.id] = { x: 0, y: 0, hidden: false, dead: false };
  const frames: Frame[] = [];
  animation.stops.forEach((stop, stopIndex) => {
    const base = apply(carry, stop.actors);
    const moveMs = stop.moveMs ?? 1200, holdMs = stop.holdMs ?? 1800;
    if (!stop.variants?.length) {
      frames.push({ key: stop.id, stopIndex, main: true, actors: base, effects: stop.effects ?? [], caption: stop.caption, moveMs, holdMs });
      carry = base; return;
    }
    stop.variants.forEach((v, i) => {
      const actors = apply(base, v.actors);
      frames.push({ key: stop.id + v.id, stopIndex, variantId: v.id, main: i === 0, actors, effects: [...(stop.effects ?? []), ...(v.effects ?? [])], caption: `${stop.caption} ${v.caption}`, moveMs, holdMs });
      if (i === 0) carry = actors;
    });
  });
  return frames;
}
