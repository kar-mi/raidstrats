export interface Tag { id: string; name: string }
export interface TagGroup { id: string; name: string; tags: Tag[] }
export interface Game { id: string; name: string; tagline: string; tagGroups?: TagGroup[] }
export interface Diagram { src: string; alt: string; caption: string }
export interface Video { title: string; url: string; phaseId?: string }
export interface Phase { id: string; title: string; summary: string; steps: string[]; roleNotes?: { role: string; text: string }[]; diagrams?: Diagram[] }
export interface Strategy { id: string; name: string; overview: string; reminders: string[]; updated: string; phases: Phase[]; diagrams?: Diagram[]; videos?: Video[]; boards?: { title: string; url: string }[]; tags?: string[] }
export interface Encounter { id: string; name: string; subtitle: string; strategies: Strategy[] }
export interface Raid { id: string; gameId: string; name: string; description: string; image?: string; difficulty?: string; sample: boolean; tags?: string[]; encounters: Encounter[] }
export interface Catalog { games: Game[]; raids: Raid[] }
export interface ApiError { error: { code: string; message: string } }
