import type { MechanicAnimation } from './animation';

export interface Tag { id: string; name: string }
export interface TagGroup { id: string; name: string; tags: Tag[] }
export interface Game { id: string; name: string; tagline?: string; tagGroups?: TagGroup[] }

export interface Diagram { src: string; alt: string; caption: string }
export interface Video { title: string; url: string; phaseId?: string }
export interface Board { title: string; url: string }
export interface RoleNote { role: string; text: string }

/** A boss HP window in percent. `to` omitted means a single trigger point; `to: 0` means until the kill. */
export interface HpWindow { from: number; to?: number }

/** `repeats` marks a recurring mechanic; otherwise the phase belongs to the fight timeline. */
export interface Phase<A = MechanicAnimation> {
  id: string;
  title: string;
  summary: string;
  steps: string[];
  roleNotes?: RoleNote[];
  diagrams?: Diagram[];
  animations?: A[];
  hp?: HpWindow[];
  hpApprox?: boolean;
  repeats?: boolean;
}

/** A boss's basic attack. `unlocksAt` is the HP percent where it joins the rotation. */
export interface Attack { id: string; name: string; description: string; target?: string; unlocksAt?: number; diagrams?: Diagram[] }

export interface Strategy<A = MechanicAnimation> {
  id: string;
  name: string;
  overview: string;
  reminders: string[];
  updated: string;
  phases: Phase<A>[];
  attacks?: Attack[];
  diagrams?: Diagram[];
  videos?: Video[];
  boards?: Board[];
  tags?: string[];
}

export interface Encounter<A = MechanicAnimation> { id: string; name: string; subtitle: string; strategies: Strategy<A>[] }

export interface Raid {
  id: string;
  gameId: string;
  name: string;
  description: string;
  image?: string;
  difficulty?: string;
  sample: boolean;
  tags?: string[];
  encounters: Encounter[];
}

export interface Catalog { games: Game[]; raids: Raid[] }
