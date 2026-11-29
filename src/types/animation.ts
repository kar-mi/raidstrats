/** Arena coordinates: circle of radius 100 centred on 0,0. North is -y, east is +x. */
export interface Point { x: number; y: number }

export type ActorKind = 'boss' | 'player' | 'add';
export type Role = 'tank' | 'healer' | 'dps';

export interface AnimActor { id: string; kind: ActorKind; label: string; role?: Role }

/** Per-stop actor state. Anything left out keeps its state from the previous stop. */
export interface ActorState { x?: number; y?: number; hidden?: boolean; dead?: boolean; marker?: 'eye' | null }

export interface LineEffect { kind: 'line'; from: string; to: string; extend?: boolean; castMs?: number; result?: 'hit' | 'miss' }
export interface PuddleEffect { kind: 'puddle'; at: Point | string; r?: number }
export interface ArrowEffect { kind: 'arrow'; from: Point | string; to: Point | string }
/** Cells like "A1": column letter west→east, row number north→south. Grid arenas only. */
export interface TilesEffect { kind: 'tiles'; cells: string[]; tone: 'miss' | 'bait' | 'safe' }
export interface OrbEffect { kind: 'orb'; at: Point | string }
export interface BandEffect { kind: 'band'; from: Point; to: Point; width?: number }
export interface RingEffect { kind: 'ring'; at: Point; r: number; durMs?: number }

export type AnimEffect = LineEffect | PuddleEffect | ArrowEffect | TilesEffect | OrbEffect | BandEffect | RingEffect;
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
