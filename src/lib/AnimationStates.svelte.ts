import type { MechanicAnimation } from '../types';
import type { Choices } from './animation/FrameResolver';

export type Media = { kind: 'image'; src: string; alt: string; caption: string } | { kind: 'animation'; animation: MechanicAnimation; startKey?: string };

/** Per-animation playback position and option choices, shared between the inline view and its enlarged copy. */
export class AnimationStates {
  keys = $state<Record<string, string | undefined>>({});
  choices = $state<Record<string, Choices | undefined>>({});
}
