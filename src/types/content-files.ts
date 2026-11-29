import type { Encounter, Raid } from './catalog';

/** `raids/<game>/<raid>/raid.json`: encounters are listed by id, in order. */
export type RaidFile = Omit<Raid, 'encounters'> & { encounters: string[] };

/** `raids/<game>/<raid>/encounters/<id>.json`: animations are listed by id. */
export type EncounterFile = Encounter<string>;
