export interface Tag { id: string; name: string }
export interface TagGroup { id: string; name: string; tags: Tag[] }
export interface Game { id: string; name: string; tagline?: string; tagGroups?: TagGroup[] }
export interface Diagram { src: string; alt: string; caption: string }
export interface Video { title: string; url: string; phaseId?: string }
/** Arena coordinates: circle of radius 100 centred on 0,0. North is -y, east is +x. */
export interface Point { x: number; y: number }
export interface AnimActor { id: string; kind: 'boss' | 'player' | 'add'; label: string; role?: 'tank' | 'healer' | 'dps' }
/** Per-stop actor state. Anything left out keeps its state from the previous stop. */
export interface ActorState { x?: number; y?: number; hidden?: boolean; dead?: boolean; marker?: 'eye' | null }
export type AnimEffect =
  | { kind: 'line'; from: string; to: string; extend?: boolean; castMs?: number; result?: 'hit' | 'miss' } // from/to = actor ids; extend = run to arena edge
  | { kind: 'puddle'; at: Point | string; r?: number } // string = actor id
  | { kind: 'arrow'; from: Point | string; to: Point | string } // movement hint
  | { kind: 'tiles'; cells: string[]; tone: 'miss' | 'bait' | 'safe' } // grid arenas only; miss = red, bait = yellow circle, safe = blue; cells like "A1" (column letter west→east, row number north→south)
  | { kind: 'orb'; at: Point | string } // a blue orb to collect or soak
  | { kind: 'band'; from: Point; to: Point; width?: number } // a wide line AoE, e.g. a breath
  | { kind: 'ring'; at: Point; r: number; durMs?: number }; // a jump ring expanding from `at` to radius `r` (default 2200 ms)
export interface AnimVariant { id: string; label: string; caption: string; actors?: Record<string, ActorState>; effects?: AnimEffect[] }
/** A viewer-facing toggle, e.g. which way a breath goes. The first choice is the default. */
export interface AnimOption { id: string; label: string; choices: { id: string; label: string }[] }
/** Applied on top of its stop when every option in `when` has the given choice selected. Its caption is appended to the stop's. */
export interface AnimCase { when: Record<string, string>; caption?: string; actors?: Record<string, ActorState>; effects?: AnimEffect[] }
export interface AnimStop {
  id: string; // "1", "2", ... ; variants render as "2a", "2b"
  label: string; // short chip text
  caption: string; // sentence shown under the arena
  moveMs?: number; // time to animate into this stop (default 1200)
  holdMs?: number; // pause at the stop during autoplay (default 1800)
  actors?: Record<string, ActorState>;
  effects?: AnimEffect[];
  cases?: AnimCase[];
  variants?: AnimVariant[];
}
/** `grid` swaps the round arena for an N×N square grid spanning -84..84 (cells 168/N wide). */
export interface MechanicAnimation { id: string; title: string; caption: string; grid?: number; options?: AnimOption[]; actors: AnimActor[]; stops: AnimStop[] }
/** A boss HP window in percent. `to` omitted means a single trigger point; `to: 0` means until the kill. */
export interface HpWindow { from: number; to?: number }
/** `repeats` marks a recurring mechanic; otherwise the phase belongs to the fight timeline. `hp` shows a mini HP bar, `hpApprox` marks the windows as estimates. */
export interface Phase { id: string; title: string; summary: string; steps: string[]; roleNotes?: { role: string; text: string }[]; diagrams?: Diagram[]; animations?: MechanicAnimation[]; hp?: HpWindow[]; hpApprox?: boolean; repeats?: boolean }
/** A boss's basic attack. `unlocksAt` is the HP percent where it joins the rotation. */
export interface Attack { id: string; name: string; description: string; target?: string; unlocksAt?: number; diagrams?: Diagram[] }
export interface Strategy { id: string; name: string; overview: string; reminders: string[]; updated: string; phases: Phase[]; attacks?: Attack[]; diagrams?: Diagram[]; videos?: Video[]; boards?: { title: string; url: string }[]; tags?: string[] }
export interface Encounter { id: string; name: string; subtitle: string; strategies: Strategy[] }
export interface Raid { id: string; gameId: string; name: string; description: string; image?: string; difficulty?: string; sample: boolean; tags?: string[]; encounters: Encounter[] }
export interface Catalog { games: Game[]; raids: Raid[] }
export interface ApiError { error: { code: string; message: string } }
