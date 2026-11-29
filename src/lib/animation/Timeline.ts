import type { Frame } from './FrameResolver';
import { clamp01, ease } from './geometry';

export const FADE_MS = 300;
export const FLASH_MS = 450;
export const RING_MS = 2200;
const CAST_SCALE = 0.3;
const CAST_MAX_MS = 1500;
const DEFAULT_CAST_MS = 5000;
const ARROW_LEAD_MS = 900;
const ARROW_REST = 0.4;

export interface LineState { progress: number; glow: number; casting: number; flash: number }
export interface RingState { radius: number; alpha: number }

/**
 * When each part of a frame plays, in ms from the frame's start.
 * Arrows lead, then actors move, then effects fade in, line casts run and flash, and rings expand.
 */
export class FrameTimeline {
  readonly hasLine: boolean;
  readonly cast: number;
  /** Steps with arrows show them first, so the viewer sees where everyone is going before they move. */
  readonly lead: number;
  readonly arrive: number;
  readonly end: number;
  readonly holdEnd: number;

  constructor(readonly frame: Frame, readonly reduced: boolean) {
    const lines = frame.effects.flatMap(e => (e.kind === 'line' ? [e] : []));
    const rings = frame.effects.flatMap(e => (e.kind === 'ring' ? [e] : []));
    this.hasLine = lines.length > 0;
    this.cast = Math.min(CAST_MAX_MS, Math.max(0, ...lines.map(e => (e.castMs ?? DEFAULT_CAST_MS) * CAST_SCALE)));
    this.lead = reduced || !frame.effects.some(e => e.kind === 'arrow') ? 0 : ARROW_LEAD_MS;
    this.arrive = reduced ? 0 : this.lead + frame.moveMs;
    const ringMs = reduced ? 0 : Math.max(0, ...rings.map(e => e.durMs ?? RING_MS));
    this.end = this.arrive + Math.max(this.hasLine ? FADE_MS + this.cast + FLASH_MS : FADE_MS, ringMs ? ringMs + FADE_MS : 0);
    this.holdEnd = this.end + frame.holdMs;
  }

  /** The moment a line lands. */
  get impact(): number {
    return this.arrive + FADE_MS + this.cast;
  }

  at(t: number): Moment {
    return new Moment(this, t);
  }
}

/** Everything the arena needs to draw a frame at time t. */
export class Moment {
  constructor(private readonly timeline: FrameTimeline, readonly t: number) {}

  private get sinceImpact(): number {
    return this.t - this.timeline.impact;
  }

  /** Eased 0..1 progress of actors from their previous positions. */
  get movement(): number {
    const { lead, arrive } = this.timeline;
    const duration = arrive - lead;
    return duration <= 0 ? 1 : ease(clamp01((this.t - lead) / duration));
  }

  /** Arrows fade in during the lead, stay while actors move, then dim once they arrive. */
  get arrowAlpha(): number {
    const { reduced, arrive } = this.timeline;
    if (reduced) return 1;
    if (this.t < arrive) return Math.min(1, this.t / FADE_MS);
    return Math.max(ARROW_REST, 1 - ((1 - ARROW_REST) * (this.t - arrive)) / FADE_MS);
  }

  get effectAlpha(): number {
    return clamp01((this.t - this.timeline.arrive) / FADE_MS);
  }

  /** Puddles left by a line appear only once it lands. */
  get puddleAlpha(): number {
    return this.timeline.hasLine ? clamp01(this.sinceImpact / FADE_MS) : this.effectAlpha;
  }

  get lineDone(): boolean {
    return !this.timeline.hasLine || this.t >= this.timeline.impact;
  }

  get line(): LineState {
    const { reduced, arrive, cast } = this.timeline;
    const done = this.lineDone;
    return {
      progress: reduced ? 1 : clamp01((this.t - arrive - FADE_MS) / (cast || 1)),
      glow: 0.18 * this.effectAlpha * (done && this.sinceImpact > FLASH_MS ? 0 : 1),
      casting: 0.6 * this.effectAlpha * (done ? 0 : 1),
      flash: done ? Math.max(0, 1 - this.sinceImpact / FLASH_MS) * 0.9 : 0,
    };
  }

  /** A ring expands once after actors arrive, then rests as a dimmed snapshot half-way out so a paused step still shows it. */
  ring(r: number, durMs = RING_MS): RingState {
    const { reduced, arrive } = this.timeline;
    const u = reduced ? 1 : (this.t - arrive) / durMs;
    if (u < 0) return { radius: 0, alpha: 0 };
    if (u < 1) return { radius: r * ease(u), alpha: u < 0.8 ? 1 : 1 - (u - 0.8) / 0.2 };
    return { radius: r * 0.5, alpha: Math.min(0.85, ((this.t - arrive - durMs) / FADE_MS) * 0.85) };
  }
}
