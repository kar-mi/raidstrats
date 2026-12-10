import type { MechanicAnimation, PlayerColor, Point } from '../../types';
import { FrameResolver, type Choices, type Frame } from './FrameResolver';
import { FrameTimeline } from './FrameTimeline';
import { lerp } from './geometry';

/** Far enough past every frame's end that it renders fully played. */
const SETTLED = 1e9;
const MAX_TICK_MS = 100;

export interface PlayerSource {
  animation(): MechanicAnimation;
  choices(): Choices | undefined;
  setChoices(choices: Choices): void;
}

/** Playback state for a mechanic animation: which frame is shown, how far into it, and where actors are drawn. */
export class AnimationPlayer {
  #source: PlayerSource;
  #reduced: boolean;
  #from = $state.raw<Record<string, Point>>({});

  index = $state(0);
  t = $state(0);
  playing = $state(false);

  readonly resolver = $derived.by(() => new FrameResolver(this.#source.animation()));
  readonly selected = $derived.by(() => this.resolver.choices(this.#source.choices()));
  readonly options = $derived.by(() => this.resolver.options(this.selected));
  readonly stops = $derived.by(() => this.resolver.stops(this.selected));
  readonly frames = $derived.by(() => this.resolver.frames(this.selected));
  readonly mainFrames = $derived.by(() => this.frames.filter(f => f.main));
  /** Clamped, since a choice made in another animation (a shared option) can drop frames before `restart` runs. */
  readonly frame = $derived.by(() => this.frames[Math.min(this.index, this.frames.length - 1)]);
  readonly previousMain = $derived.by(() => this.mainFrames[this.frame.stopIndex - 1]);
  readonly timeline = $derived.by(() => new FrameTimeline(this.frame, this.#reduced));
  readonly moment = $derived.by(() => this.timeline.at(this.t));
  readonly title = $derived.by(() => this.resolver.title(this.frame));
  readonly allCaptions = $derived.by(() => this.resolver.allCaptions());
  readonly isFirst = $derived.by(() => this.frame.stopIndex === 0);
  readonly isLast = $derived.by(() => this.frame.stopIndex === this.mainFrames.length - 1);

  readonly positions = $derived.by(() => {
    const u = this.moment.movement;
    const out: Record<string, Point> = {};
    for (const id in this.frame.actors) out[id] = lerp(this.#from[id] ?? this.frame.actors[id], this.frame.actors[id], u);
    return out;
  });

  constructor(source: PlayerSource, reduced: boolean, startKey?: string) {
    this.#source = source;
    this.#reduced = reduced;
    this.index = Math.max(0, this.frames.findIndex(f => f.key === startKey));
    this.t = reduced || startKey ? SETTLED : 0;
  }

  get reduced(): boolean {
    return this.#reduced;
  }

  at(p: Point | string): Point {
    return typeof p === 'string' ? this.positions[p] ?? { x: 0, y: 0 } : p;
  }

  /** An actor shows as dead once players have arrived and any line that kills it has landed. A player's resurrection also waits for arrival. */
  shownDead(id: string): boolean {
    const was = !!this.previousMain?.actors[id]?.dead;
    return this.frame.actors[id].dead ? was || (this.moment.arrived && this.moment.lineDone) : was && !this.moment.arrived && this.resolver.animation.actors.some(a => a.id === id && a.kind === 'player');
  }

  /** Cracks and invulnerability also start once players arrive. */
  shown(id: string, flag: 'cracked' | 'invuln'): boolean {
    return !!this.frame.actors[id][flag] && (!!this.previousMain?.actors[id]?.[flag] || this.moment.arrived);
  }

  /** A newly given color shows once players have arrived, so a buff appears only after its source reaches them. */
  shownColor(id: string): PlayerColor | undefined {
    const now = this.frame.actors[id].color;
    const before = this.previousMain?.actors[id]?.color;
    return !now || !this.previousMain || before === now || this.moment.arrived ? now : before;
  }

  goto(i: number, keepPlaying = false): void {
    if (i < 0 || i >= this.frames.length) return;
    this.#glideFromHere();
    this.index = i;
    if (!keepPlaying) this.playing = false;
  }

  gotoKey(key: string): void {
    this.goto(this.frames.findIndex(f => f.key === key));
  }

  gotoStop(stopIndex: number, keepPlaying = false): void {
    this.goto(this.#mainIndex(stopIndex), keepPlaying);
  }

  step(delta: number): void {
    if (this.#mainIndex(this.frame.stopIndex + delta) >= 0) this.gotoStop(this.frame.stopIndex + delta);
  }

  /** Switches an option and starts the animation over from its first stop, still playing if it was. */
  choose(option: string, choice: string): void {
    if (this.selected[option] === choice) return;
    this.#source.setChoices({ ...this.selected, [option]: choice });
    this.restart(this.playing);
  }

  restart(play = false): void {
    this.#from = {};
    this.index = 0;
    this.#rewind();
    this.playing = play;
  }

  toggle(): void {
    if (this.playing) this.playing = false;
    else if (this.isLast && this.t >= this.timeline.end) this.restart(true);
    else this.playing = true;
  }

  pause(): void {
    this.playing = false;
  }

  /** Starts the frame loop; returns a function that stops it. */
  run(): () => void {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      this.#advance(Math.min(MAX_TICK_MS, now - last));
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }

  #advance(dt: number): void {
    const { end, holdEnd } = this.timeline;
    if (this.t < end || (this.playing && this.t < holdEnd)) this.t += dt;
    else if (this.playing) {
      const next = this.#mainIndex(this.frame.stopIndex + 1);
      if (next >= 0) this.goto(next, true);
      else this.playing = false;
    }
  }

  #mainIndex(stopIndex: number): number {
    const f = this.mainFrames[stopIndex];
    return f ? this.frames.indexOf(f) : -1;
  }

  #glideFromHere(): void {
    const snapshot: Record<string, Point> = {};
    for (const id in this.positions) snapshot[id] = { ...this.positions[id] };
    this.#from = snapshot;
    this.#rewind();
  }

  #rewind(): void {
    this.t = this.#reduced ? SETTLED : 0;
  }
}
