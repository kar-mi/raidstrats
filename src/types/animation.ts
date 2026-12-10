/** Arena coordinates: circle of radius 100 centred on 0,0. North is -y, east is +x. */
export interface Point { x: number; y: number }

// Each string enum is a const list, so the content validator checks against the same values the types allow.
export const ACTOR_KINDS = ['boss', 'player', 'add', 'crystal', 'orb', 'blade', 'spear', 'boulder', 'bomb'] as const;
export const ROLES = ['tank', 'healer', 'dps'] as const;
export const PLAYER_COLORS = ['red', 'blue', 'white', 'dark', 'orange'] as const;
export const LINE_RESULTS = ['hit', 'miss'] as const;
export const LINE_TONES = ['red', 'green'] as const;
export const PUDDLE_TONES = ['bait', 'safe', 'yellow', 'white', 'dark', 'aura', 'blue', 'boundary', 'red'] as const;
export const TILE_TONES = ['miss', 'bait', 'safe'] as const;
export const BAND_TONES = ['red', 'purple'] as const;
export const LIGHTNING_HITS = ['line', 'outside'] as const;
export const RING_TONES = ['purple', 'yellow'] as const;
export const DONUT_TONES = ['purple', 'yellow'] as const;
export const CONE_STAGES = ['telegraph', 'strike', 'follow'] as const;
export const CONE_TONES = ['red', 'yellow'] as const;
export const CAST_UNITS = ['hits'] as const;

export type ActorKind = typeof ACTOR_KINDS[number];
export type Role = typeof ROLES[number];
export type PlayerColor = typeof PLAYER_COLORS[number];

/** An `orb` is a small moving orb in its state's `color`, and vanishes once it arrives if `dead`. A `spear` stands upright and glows in its state's `color`. A `blade` is a circular saw; `dead` shows it broken. A `boulder` or `bomb` shows as rubble once `dead`. `small` draws a boss with a smaller circle. `large` draws a crystal as a big diamond that fits around a player, with no circle. */
export interface AnimActor { id: string; kind: ActorKind; label: string; role?: Role; small?: boolean; large?: boolean }

/**
 * Per-stop actor state. Anything left out keeps its state from the previous stop.
 * `cracked`: a crystal hit once. `dead`: a killed add or broken object. `invuln`: a blue protective glow. `facing`: a compass bearing (0 north, 90 east). `marker`: an overhead eye or numbered bait marker (1–8).
 */
export interface ActorState { x?: number; y?: number; hidden?: boolean; dead?: boolean; marker?: 'eye' | number | null; color?: PlayerColor | null; cracked?: boolean; invuln?: boolean; facing?: number | null }

/**
 * A wide red line attack from `from` to `to` that casts, then flashes. `extend` carries it on to the arena edge.
 * `projectile` draws a small oval travelling along a faint guide line instead, in `tone` (red by default, or green);
 * `interceptedBy` stops the projectile at that actor, who steps in its way.
 */
export interface LineEffect { kind: 'line'; from: string; to: string; extend?: boolean; castMs?: number; result?: typeof LINE_RESULTS[number]; projectile?: boolean; tone?: typeof LINE_TONES[number]; interceptedBy?: string }
/** Red by default (or `red`, to name it alongside `dark`); `bait` is yellow, `safe` green, `blue` a protective barrier, `boundary` a faint blue confinement circle. `white` and `dark` use their named colors. `aura` is a red outlined ring. `steady` skips the fade-in; `pulse` flashes the area in its own color on impact. */
export interface PuddleEffect { kind: 'puddle'; at: Point | string; r?: number; tone?: typeof PUDDLE_TONES[number]; steady?: boolean; pulse?: boolean }
export interface ArrowEffect { kind: 'arrow'; from: Point | string; to: Point | string }
/** Cells like "A1": column letter west→east, row number north→south. Grid arenas only. */
export interface TilesEffect { kind: 'tiles'; cells: string[]; tone: typeof TILE_TONES[number] }
/** Blue by default. `eye` draws an eye on it; `order` numbers it. */
export interface OrbEffect { kind: 'orb'; at: Point | string; color?: PlayerColor; eye?: boolean; order?: number }
/** A strip from `from` to `to`. Yellow by default, or red or purple. `steady` keeps it at full strength instead of fading in each step. */
export interface BandEffect { kind: 'band'; from: Point; to: Point; width?: number; tone?: typeof BAND_TONES[number]; steady?: boolean }
/** A red strip from `from` to `to` (points or actors) that follows them as they move. `extend` carries it on to the arena edge. */
export interface LaneEffect { kind: 'lane'; from: Point | string; to: Point | string; width?: number; extend?: boolean }
/**
 * A lightning line across the round arena. `hit: 'line'`: a yellow telegraph charges, flashes purple and leaves a purple line on the ground.
 * `hit: 'outside'`: that purple line is still down while actors move in, then the arena outside it flashes purple. Works on round and square (grid) arenas.
 */
export interface LightningEffect { kind: 'lightning'; from: Point; to: Point; width?: number; hit: typeof LIGHTNING_HITS[number]; chargeMs?: number }
/** An expanding ring, red by default, or purple or yellow. `delayMs` holds it back after actors arrive, so several rings can go out one after another. */
export interface RingEffect { kind: 'ring'; at: Point; r: number; durMs?: number; delayMs?: number; tone?: typeof RING_TONES[number] }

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

/** A danger ring around `at` (default the arena centre), between radius `inner` and `outer` (default the arena edge), red by default. Round arenas only. */
export interface DonutEffect { kind: 'donut'; inner: number; outer?: number; at?: Point; tone?: typeof DONUT_TONES[number] }
/** A tornado travelling from `from` to `to`. */
export interface TornadoEffect { kind: 'tornado'; from: Point; to: Point; durMs?: number }
/**
 * A cone breath from `from` aimed at `to` (actors or points). `angle` is its width in degrees (default 60); without `r` it reaches the arena edge.
 * `stage: 'telegraph'`: a yellow cone fills outward from its source, up to `fill` of its length (default 1).
 * `stage: 'strike'`: the yellow cone starts `fill` full (default 1) and finishes filling while actors move out, then it strikes.
 * `stage: 'follow'`: shown for the whole step, turning with whoever it is aimed at.
 * `tone: 'red'` draws the warning in red instead of yellow. `tone: 'yellow'` keeps the strike yellow and flashes it white.
 * Aim a strike at a point so it doesn't follow the baiter as they leave.
 */
export interface ConeEffect { kind: 'cone'; from: Point | string; to: Point | string; stage: typeof CONE_STAGES[number]; tone?: typeof CONE_TONES[number]; angle?: number; r?: number; fill?: number; chargeMs?: number }

/** A white slice from `from`, `angle` degrees wide (default 30), whose middle turns between two compass bearings while actors move. Equal bearings make it fade in on arrival. */
export interface SliceEffect { kind: 'slice'; from: Point | string; fromDeg: number; toDeg: number; angle?: number }
/** A brief pale line, e.g. a ranged player killing an add. */
/** A green flash around a crystal as a player breaks it. */
export interface BurstEffect { kind: 'burst'; at: Point | string }
export interface ShotEffect { kind: 'shot'; from: Point | string; to: Point | string }

export type AnimEffect = LineEffect | PuddleEffect | ArrowEffect | TilesEffect | OrbEffect | BandEffect | LaneEffect | RingEffect | SweepEffect | BeamEffect | LightningEffect
  | DonutEffect | TornadoEffect | ConeEffect | SliceEffect | ShotEffect | BurstEffect;
export type EffectKind = AnimEffect['kind'];

export interface AnimVariant { id: string; label: string; caption: string; actors?: Record<string, ActorState>; effects?: AnimEffect[] }

/** A viewer-facing toggle, e.g. which way a breath goes. The first choice is the default. With `when`, the toggle shows only while the earlier options it names have those choices; otherwise it stays on its first choice.
 * `shared`: a two-choice switch whose setting is shared by every animation on the page with an option of the same id, e.g. Normal/Hard mode. */
export interface AnimOption { id: string; label: string; choices: { id: string; label: string }[]; when?: Record<string, string>; shared?: boolean }

/** Applied on top of its stop when every option in `when` has the given choice selected. Its caption is appended to the stop's. */
export interface AnimCase { when: Record<string, string>; caption?: string; actors?: Record<string, ActorState>; effects?: AnimEffect[] }

/** A small countdown bar beneath the actor `under` (or over it, with `above`) that runs from `fromS` to `toS` seconds left, out of `totalS`, while actors move. With `unit: 'hits'` the values are a hit counter (shown as "N/total") instead of seconds. */
export interface AnimCast { label: string; fromS: number; toS: number; totalS: number; under: string; above?: boolean; unit?: typeof CAST_UNITS[number] }

/** `when`: the stop is shown only when every option in it has the given choice selected. Not allowed on the first stop. */
export interface AnimStop {
  id: string;
  label: string;
  caption: string;
  when?: Record<string, string>;
  moveMs?: number;
  holdMs?: number;
  cast?: AnimCast;
  actors?: Record<string, ActorState>;
  effects?: AnimEffect[];
  cases?: AnimCase[];
  variants?: AnimVariant[];
}

/** `grid` swaps the round arena for an N×N square grid. `gridLines: false` keeps the square arena but hides the grid lines and inner square. `border: 'purple'` swaps the square arena's red wall for a thinner purple one. */
/** `radius` sizes a round arena (default 100) without changing the view, e.g. to leave room outside it. */
export interface MechanicAnimation { id: string; title: string; caption: string; grid?: number; gridLines?: boolean; border?: 'purple'; radius?: number; options?: AnimOption[]; actors: AnimActor[]; stops: AnimStop[] }
