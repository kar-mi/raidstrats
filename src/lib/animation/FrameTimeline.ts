import type { Frame } from './FrameResolver';
import { clamp01, ease } from './geometry';

export const FADE_MS = 300;
export const FLASH_MS = 450;
export const BURST_MS = 900;
export const RING_MS = 2200;
export const SWEEP_MS = 1800;
export const BEAM_MS = 2400;
/** How bright a finished beam stays, so a paused step still shows what it swept. */
const BEAM_REST = 0.6;
export const TORNADO_MS = 1800;
/** How long a tornado's yellow path shows before the tornado sets off. */
export const TORNADO_WARN_MS = 1000;
export const CHARGE_MS = 1600;
const CAST_SCALE = 0.3;
const CAST_MAX_MS = 1500;
const DEFAULT_CAST_MS = 5000;
const ARROW_LEAD_MS = 900;
const ARROW_REST = 0.4;

export interface LineState { progress: number; glow: number; casting: number; flash: number }
export interface RingState { radius: number; alpha: number }
export interface SweepState { progress: number; alpha: number }
/** telegraph: the yellow path; progress / alpha: the tornado itself. */
export interface TornadoState { telegraph: number; progress: number; alpha: number }
/** telegraph: the yellow cone; fill: how far its darker front has spread out; hit: the struck cone; flash: the strike. */
export interface ConeState { telegraph: number; fill: number; hit: number; flash: number }
/** telegraph: the yellow line; fill: how far its two strips have closed in; line / outside: the purple areas; flash: the strike on whichever just hit. */
export interface LightningState { telegraph: number; fill: number; line: number; outside: number; flash: number }

/**
 * When each part of a frame plays, in ms from the frame's start.
 * Arrows lead, then actors move, then effects fade in, line casts run and flash, rings expand, walls sweep, tornadoes travel, and cones charge and strike.
 * Lightning lines charge from the frame's start, so actors move while the yellow fills in, and strike once everyone has arrived.
 */
export class FrameTimeline {
  readonly hasLine: boolean;
  readonly cast: number;
  /** Steps with arrows show them first, so the viewer sees where everyone is going before they move. */
  readonly lead: number;
  readonly arrive: number;
  readonly end: number;
  readonly holdEnd: number;
  /** When, after actors arrive, finished rings are frozen for the resting snapshot: the first ring half-way out, the later ones behind it. */
  readonly ringRest: number;

  constructor(readonly frame: Frame, readonly reduced: boolean) {
    const lines = frame.effects.flatMap(e => (e.kind === 'line' ? [e] : []));
    this.ringRest = Math.min(Infinity, ...frame.effects.flatMap(e => (e.kind === 'ring' ? [(e.delayMs ?? 0) + (e.durMs ?? RING_MS) / 2] : [])));
    const plays = frame.effects.flatMap(e => (e.kind === 'ring' ? [(e.delayMs ?? 0) + (e.durMs ?? RING_MS)] : e.kind === 'sweep' ? [e.durMs ?? SWEEP_MS]
      : e.kind === 'beam' ? [e.durMs ?? BEAM_MS]
      : e.kind === 'tornado' ? [TORNADO_WARN_MS + (e.durMs ?? TORNADO_MS)]
      : e.kind === 'shot' || (e.kind === 'puddle' && e.pulse) || ((e.kind === 'puddle' || e.kind === 'donut') && e.tone === 'yellow') ? [FLASH_MS]
      : e.kind === 'burst' ? [BURST_MS]
      : e.kind === 'cone' && e.stage === 'follow' ? []
      : e.kind === 'cone' ? [e.stage === 'telegraph' ? FADE_MS + (e.chargeMs ?? CHARGE_MS) : FLASH_MS]
      : e.kind === 'lightning' && e.hit === 'outside' ? [FADE_MS + FLASH_MS] : []));
    this.hasLine = lines.length > 0;
    this.cast = Math.min(CAST_MAX_MS, Math.max(0, ...lines.map(e => (e.castMs ?? DEFAULT_CAST_MS) * CAST_SCALE)));
    this.lead = reduced || !frame.effects.some(e => e.kind === 'arrow') ? 0 : ARROW_LEAD_MS;
    this.arrive = reduced ? 0 : this.lead + frame.moveMs;
    plays.push(...frame.effects.flatMap(e => (e.kind === 'lightning' && e.hit === 'line' ? [this.lightningStrike(e.chargeMs) - this.arrive + FLASH_MS] : [])));
    const playMs = reduced ? 0 : Math.max(0, ...plays);
    this.end = this.arrive + Math.max(this.hasLine ? FADE_MS + this.cast + FLASH_MS : FADE_MS, playMs ? playMs + FADE_MS : 0);
    this.holdEnd = this.end + frame.holdMs;
  }

  /** The moment a line lands. */
  get impact(): number {
    return this.arrive + FADE_MS + this.cast;
  }

  /** When a lightning line strikes: after its charge, but never before actors arrive. */
  lightningStrike(chargeMs = CHARGE_MS): number {
    return Math.max(FADE_MS + chargeMs, this.arrive);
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

  get arrived(): boolean {
    return this.t >= this.timeline.arrive;
  }

  /** Seconds left on the frame's cast bar. */
  get castLeft(): number {
    const cast = this.timeline.frame.cast;
    if (!cast) return 0;
    const { arrive } = this.timeline;
    return cast.fromS + (cast.toS - cast.fromS) * (arrive > 0 ? clamp01(this.t / arrive) : 1);
  }

  /** A turning slice's middle bearing. It moves with the actors, or fades in on arrival if it doesn't turn. */
  slice(fromDeg: number, toDeg: number): { deg: number; alpha: number } {
    return { deg: fromDeg + (toDeg - fromDeg) * this.movement, alpha: fromDeg === toDeg ? this.effectAlpha : 1 };
  }

  /** A shot flashes on arrival, then stays faint. */
  get shotAlpha(): number {
    if (!this.arrived) return 0;
    return Math.max(0.25, this.timeline.reduced ? 0 : 1 - (this.t - this.timeline.arrive) / FLASH_MS);
  }

  /** A burst grows and fades once actors arrive, then stays faint. */
  get burst(): { progress: number; alpha: number } {
    if (!this.arrived) return { progress: 0, alpha: 0 };
    const u = this.timeline.reduced ? 1 : clamp01((this.t - this.timeline.arrive) / BURST_MS);
    return { progress: ease(u), alpha: Math.max(0.25, 1 - u) };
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

  /** The white flash as a yellow area hits, once actors arrive. */
  get areaFlash(): number {
    const { reduced, arrive } = this.timeline;
    return reduced || !this.arrived ? 0 : Math.max(0, 1 - (this.t - arrive) / FLASH_MS);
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

  /**
   * A ring expands once, `delayMs` after actors arrive, then rests as a dimmed snapshot so a paused step still shows it.
   * Every ring in the frame rests at the same moment (see `ringRest`), so staggered rings stay staggered in the snapshot.
   */
  ring(r: number, durMs = RING_MS, delayMs = 0): RingState {
    const { u, alpha } = this.playOnce(durMs, ease, delayMs);
    const { reduced, arrive, ringRest } = this.timeline;
    if (!reduced && this.t < arrive + delayMs + durMs) return { radius: r * u, alpha };
    const rest = clamp01((ringRest - delayMs) / durMs);
    return { radius: r * ease(rest), alpha: rest > 0 ? alpha : 0 };
  }

  /** A wall sweeps across once after actors arrive, then rests as a dimmed snapshot half-way across. */
  sweep(durMs = SWEEP_MS): SweepState {
    const { u, alpha } = this.playOnce(durMs, u => u);
    return { progress: u, alpha };
  }

  /** A beam turns once after actors arrive, then rests dimmed at its end so the swept area stays visible. */
  beam(durMs = BEAM_MS): SweepState {
    const { reduced, arrive } = this.timeline;
    const u = reduced ? 1 : (this.t - arrive) / durMs;
    if (u < 0) return { progress: 0, alpha: 0 };
    if (u < 1) return { progress: u, alpha: 1 };
    return { progress: 1, alpha: reduced ? BEAM_REST : Math.max(BEAM_REST, 1 - ((1 - BEAM_REST) * (this.t - arrive - durMs)) / FADE_MS) };
  }

  /**
   * A tornado's yellow path fades in once actors arrive. After TORNADO_WARN_MS the tornado travels along it once,
   * then both rest as a dimmed snapshot half-way along.
   */
  travel(durMs = TORNADO_MS): TornadoState {
    const { u, alpha } = this.playOnce(durMs, u => u, TORNADO_WARN_MS);
    const warning = this.timeline.reduced || this.t >= this.timeline.arrive + TORNADO_WARN_MS ? 0 : this.effectAlpha;
    return { telegraph: Math.max(warning, alpha), progress: u, alpha };
  }

  /**
   * A cone telegraph: once actors arrive, a yellow cone fades in and fills outward from its source up to `fill`, then stays.
   * A cone strike: the yellow cone, already `fill` full, finishes filling while actors move; once they arrive it strikes, flashes and stays down dimmed.
   */
  cone(stage: 'telegraph' | 'strike' | 'follow', fill = 1, chargeMs = CHARGE_MS): ConeState {
    const { reduced, arrive } = this.timeline;
    if (stage === 'follow') return { telegraph: 1, fill: 0, hit: 0, flash: 0 };
    if (stage === 'telegraph') {
      const since = reduced ? Infinity : this.t - arrive - FADE_MS;
      return { telegraph: this.effectAlpha, fill: fill * clamp01(since / (chargeMs || 1)), hit: 0, flash: 0 };
    }
    const since = reduced ? Infinity : this.t - arrive;
    const struck = since >= 0;
    const filled = fill + (1 - fill) * (arrive > 0 ? clamp01(this.t / arrive) : 1);
    return { telegraph: struck ? 0 : 1, fill: struck ? 1 : filled, hit: struck ? 1 : 0, flash: struck ? Math.max(0, 1 - since / FLASH_MS) : 0 };
  }

  /**
   * A lightning line hit: the yellow telegraph fades in once actors arrive, its strips close in, then it strikes purple and stays on the ground.
   * An outside hit: the purple line is already down while actors move in; once they arrive, the outside strikes and stays.
   */
  lightning(hit: 'line' | 'outside', chargeMs = CHARGE_MS): LightningState {
    const { reduced, arrive } = this.timeline;
    if (hit === 'line') {
      const strike = this.timeline.lightningStrike(chargeMs);
      const struck = reduced || this.t >= strike;
      return {
        telegraph: struck ? 0 : clamp01(this.t / FADE_MS),
        fill: reduced ? 1 : clamp01((this.t - FADE_MS) / (strike - FADE_MS || 1)),
        line: struck ? 1 : 0,
        outside: 0,
        flash: struck && !reduced ? Math.max(0, 1 - (this.t - strike) / FLASH_MS) : 0,
      };
    }
    const since = reduced ? Infinity : this.t - arrive - FADE_MS;
    const struck = since >= 0;
    return {
      telegraph: 0,
      fill: 1,
      line: struck ? Math.max(0, 1 - since / FADE_MS) : 1,
      outside: struck ? 1 : 0,
      flash: struck ? Math.max(0, 1 - since / FLASH_MS) : 0,
    };
  }

  /** Shaped 0..1 progress of an effect that plays once and fades near its end, then rests at 0.5. */
  private playOnce(durMs: number, shape: (u: number) => number, delayMs = 0): { u: number; alpha: number } {
    const { reduced } = this.timeline;
    const start = this.timeline.arrive + delayMs;
    const u = reduced ? 1 : (this.t - start) / durMs;
    if (u < 0) return { u: 0, alpha: 0 };
    if (u < 1) return { u: shape(u), alpha: u < 0.8 ? 1 : 1 - (u - 0.8) / 0.2 };
    return { u: 0.5, alpha: Math.min(0.85, ((this.t - start - durMs) / FADE_MS) * 0.85) };
  }
}
