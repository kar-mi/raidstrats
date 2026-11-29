import { getContext, setContext } from 'svelte';
import type { MechanicAnimation } from '../types';
import type { Choices } from './animation/FrameResolver';

export type Media = { kind: 'image'; src: string; alt: string; caption: string } | { kind: 'animation'; animation: MechanicAnimation; startKey?: string };

const KEY = Symbol('encounter-media');

/**
 * The encounter page's enlarged-media dialog, plus each animation's playback position and option choices,
 * shared between the inline view and its enlarged copy.
 */
export class EncounterMedia {
  keys = $state<Record<string, string | undefined>>({});
  choices = $state<Record<string, Choices | undefined>>({});
  media = $state.raw<Media>();

  /** Inline animations pause while an enlarged copy plays. */
  get paused(): boolean {
    return this.media?.kind === 'animation';
  }

  enlarge(media: Media): void {
    this.media = media;
  }

  close(): void {
    this.media = undefined;
  }

  provide(): this {
    return setContext(KEY, this);
  }
}

export const encounterMedia = () => getContext<EncounterMedia>(KEY);
