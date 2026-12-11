import type { MechanicAnimation } from './animation';

export const RAID_STATUSES = ['draft', 'published'] as const;

export interface Tag { id: string; name: string }
export interface TagGroup { id: string; name: string; tags: Tag[] }
export interface Game { id: string; name: string; tagline?: string; tagGroups?: TagGroup[] }

export interface Diagram { src: string; alt: string; caption: string }
export interface Video { title: string; url: string; phaseId?: string }
export interface Board { title: string; url: string }
export interface RoleNote { role: string; text: string }
/** How a shared mechanic changes in one difficulty, e.g. `{ tag: "hard", text: "Only the glowing stone is safe." }`. */
export interface Variant { tag: string; text: string }

/** A boss HP window in percent. `to` omitted means a single trigger point; `to: 0` means until the kill. */
export interface HpWindow { from: number; to?: number }

/** `repeats` marks a recurring mechanic; otherwise the phase belongs to the fight timeline. */
export interface Phase {
  id: string;
  title: string;
  summary: string;
  /** Left out when an animation already shows the mechanic. */
  steps?: string[];
  /** Ids of other phases in the same strategy, shown as "See also" links. */
  related?: string[];
  roleNotes?: RoleNote[];
  diagrams?: Diagram[];
  animations?: MechanicAnimation[];
  hp?: HpWindow[];
  hpApprox?: boolean;
  repeats?: boolean;
  /** Difficulty tags when the mechanic only exists in those modes, e.g. `["hard"]`. */
  tags?: string[];
  variants?: Variant[];
}

/** A boss's basic attack. `unlocksAt` is the HP percent where it joins the rotation; `phase` is the fight phase it only appears in. */
export interface Attack { id: string; name: string; description: string; target?: string; unlocksAt?: number; phase?: number; diagrams?: Diagram[]; tags?: string[]; variants?: Variant[] }

export interface Strategy {
  id: string;
  name: string;
  overview: string;
  reminders: string[];
  updated: string;
  phases: Phase[];
  attacks?: Attack[];
  diagrams?: Diagram[];
  videos?: Video[];
  boards?: Board[];
  tags?: string[];
}

export interface Encounter { id: string; name: string; subtitle: string; strategies: Strategy[] }

export interface Raid {
  id: string;
  gameId: string;
  name: string;
  description: string;
  image?: string;
  difficulty?: string;
  status: typeof RAID_STATUSES[number];
  /** First publish date, YYYY-MM-DD. Required once published. */
  published?: string;
  tags?: string[];
  /** Its tag from the game's first tag group, which starts its URL. Filled in by CatalogIndex, not written in raid.json. */
  type?: string;
  encounters: Encounter[];
}

export interface Catalog { games: Game[]; raids: Raid[] }
