/** Arena coordinates: circle of radius 100 centred on 0,0. North is -y, east is +x. */
export interface Point { x: number; y: number }

export type ActorKind = 'boss' | 'player' | 'add';
export type Role = 'tank' | 'healer' | 'dps';
export type PlayerColor = 'red' | 'blue';

export interface AnimActor { id: string; kind: ActorKind; label: string; role?: Role }

/** Per-stop actor state. Anything left out keeps its state from the previous stop. */
export interface ActorState { x?: number; y?: number; hidden?: boolean; dead?: boolean; marker?: 'eye' | null; color?: PlayerColor | null }

export interface LineEffect { kind: 'line'; from: string; to: string; extend?: boolean; castMs?: number; result?: 'hit' | 'miss' }
/** Red by default; `tone: 'bait'` is yellow. */
export interface PuddleEffect { kind: 'puddle'; at: Point | string; r?: number; tone?: 'bait' }
export interface ArrowEffect { kind: 'arrow'; from: Point | string; to: Point | string }
/** Cells like "A1": column letter west→east, row number north→south. Grid arenas only. */
export interface TilesEffect { kind: 'tiles'; cells: string[]; tone: 'miss' | 'bait' | 'safe' }
/** Blue by default. */
export interface OrbEffect { kind: 'orb'; at: Point | string; color?: PlayerColor }
export interface BandEffect { kind: 'band'; from: Point; to: Point; width?: number }
/**
 * A lightning line across the round arena. `hit: 'line'`: a yellow telegraph charges, flashes purple and leaves a purple line on the ground.
 * `hit: 'outside'`: that purple line is still down while actors move in, then the arena outside it flashes purple. Works on round and square (grid) arenas.
 */
export interface LightningEffect { kind: 'lightning'; from: Point; to: Point; width?: number; hit: 'line' | 'outside'; chargeMs?: number }
/** An expanding ring. `delayMs` holds it back after actors arrive, so several rings can go out one after another. */
export interface RingEffect { kind: 'ring'; at: Point; r: number; durMs?: number; delayMs?: number }

/**
 * A wall at right angles to its travel, spanning the arena, whose centre moves from `from` to `to`.
 * `gaps` are offsets along the wall from its travel path; positive is to the right of the direction of travel.
 */
export interface SweepEffect { kind: 'sweep'; from: Point; to: Point; gaps?: number[]; gapWidth?: number; durMs?: number }

/**
 * A laser line from `from` that turns from compass bearing `fromDeg` to `toDeg` (0 north, 90 east, clockwise), reaching past the arena edge.
 * It turns the way the numbers go, so 270 → 125 sweeps west through south. The area it has swept stays shaded.
 */
export interface BeamEffect { kind: 'beam'; from: Point | string; fromDeg: number; toDeg: number; durMs?: number }

/** A danger ring around the arena centre, between radius `inner` and `outer` (default the arena edge). Round arenas only. */
export interface DonutEffect { kind: 'donut'; inner: number; outer?: number }
/** A tornado travelling from `from` to `to`. */
export interface TornadoEffect { kind: 'tornado'; from: Point; to: Point; durMs?: number }
/**
 * A cone breath from `from` aimed at `to` (actors or points). `angle` is its width in degrees (default 60); without `r` it reaches the arena edge.
 * `stage: 'telegraph'`: a yellow cone fills outward from its source, up to `fill` of its length (default 1).
 * `stage: 'strike'`: the yellow cone starts `fill` full (default 1) and finishes filling while actors move out, then it strikes.
 * Aim a strike at a point so it doesn't follow the baiter as they leave.
 */
export interface ConeEffect { kind: 'cone'; from: Point | string; to: Point | string; stage: 'telegraph' | 'strike'; angle?: number; r?: number; fill?: number; chargeMs?: number }

export type AnimEffect = LineEffect | PuddleEffect | ArrowEffect | TilesEffect | OrbEffect | BandEffect | RingEffect | SweepEffect | BeamEffect | LightningEffect
  | DonutEffect | TornadoEffect | ConeEffect;
export type EffectKind = AnimEffect['kind'];

export interface AnimVariant { id: string; label: string; caption: string; actors?: Record<string, ActorState>; effects?: AnimEffect[] }

/** A viewer-facing toggle, e.g. which way a breath goes. The first choice is the default. */
export interface AnimOption { id: string; label: string; choices: { id: string; label: string }[] }

/** Applied on top of its stop when every option in `when` has the given choice selected. Its caption is appended to the stop's. */
export interface AnimCase { when: Record<string, string>; caption?: string; actors?: Record<string, ActorState>; effects?: AnimEffect[] }

export interface AnimStop {
  id: string;
  label: string;
  caption: string;
  moveMs?: number;
  holdMs?: number;
  actors?: Record<string, ActorState>;
  effects?: AnimEffect[];
  cases?: AnimCase[];
  variants?: AnimVariant[];
}

/** `grid` swaps the round arena for an N×N square grid. */
export interface MechanicAnimation { id: string; title: string; caption: string; grid?: number; options?: AnimOption[]; actors: AnimActor[]; stops: AnimStop[] }
