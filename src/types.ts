export interface Game { id: string; name: string; tagline: string }
export interface Diagram { src: string; alt: string; caption: string }
export interface Video { title: string; url: string; phaseId?: string }
export interface Phase { id: string; title: string; summary: string; steps: string[]; roleNotes?: { role: string; text: string }[]; diagrams?: Diagram[] }
export interface Strategy { id: string; name: string; overview: string; reminders: string[]; updated: string; phases: Phase[]; diagrams?: Diagram[]; videos?: Video[]; boards?: { title: string; url: string }[] }
export interface Encounter { id: string; name: string; subtitle: string; strategies: Strategy[] }
export interface Raid { id: string; gameId: string; name: string; description: string; image?: string; difficulty?: string; sample: boolean; encounters: Encounter[] }
export interface Catalog { games: Game[]; raids: Raid[] }
export interface ApiError { error: { code: string; message: string } }
