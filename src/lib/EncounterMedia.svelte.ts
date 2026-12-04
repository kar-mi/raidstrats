import { getContext, setContext } from 'svelte';
import type { MechanicAnimation } from '../types';
import type { Choices } from './animation/FrameResolver';
import type { StrategyView } from './StrategyView';

export type Media = { kind: 'image'; src: string; alt: string; caption: string } | { kind: 'animation'; animation: MechanicAnimation; startKey?: string };

const KEY = Symbol('encounter-media');
/** The query parameter naming the enlarged animation, so the dialog can be linked to directly. */
const PARAM = 'mechanic';

/** The current URL with `?mechanic=` set to `id`, or removed when `id` is undefined. Keeps the other params and the hash. */
function urlWith(id: string | undefined): string {
  const params = new URLSearchParams(location.search);
  if (id) params.set(PARAM, id);
  else params.delete(PARAM);
  const search = params.toString();
  return `${location.pathname}${search ? `?${search}` : ''}${location.hash}`;
}

/**
 * The encounter page's enlarged-media dialog, plus each animation's playback position and option choices,
 * shared between the inline view and its enlarged copy. An enlarged animation is mirrored in the URL
 * (`?mechanic=<id>`), so it can be linked to and Back closes it.
 */
export class EncounterMedia {
  keys = $state<Record<string, string | undefined>>({});
  choices = $state<Record<string, Choices | undefined>>({});
  media = $state.raw<Media>();
  /** Whether `enlarge` pushed the current history entry, so closing can step back instead of leaving a duplicate. */
  private pushed = false;

  /** Inline animations pause while an enlarged copy plays. */
  get paused(): boolean {
    return this.media?.kind === 'animation';
  }

  enlarge(media: Media): void {
    this.media = media;
    if (media.kind === 'animation' && new URLSearchParams(location.search).get(PARAM) !== media.animation.id) {
      history.pushState(history.state, '', urlWith(media.animation.id));
      this.pushed = true;
    }
  }

  close(): void {
    this.media = undefined;
    if (!new URLSearchParams(location.search).has(PARAM)) return;
    if (this.pushed) history.back();
    else history.replaceState(history.state, '', urlWith(undefined));
    this.pushed = false;
  }

  /** Opens or closes the dialog to match `?mechanic=`, on load and on Back/Forward. Unknown ids are ignored. */
  syncFromUrl(view: StrategyView): void {
    const id = new URLSearchParams(location.search).get(PARAM);
    const animation = id ? view.animation(id) : undefined;
    this.pushed = false;
    this.media = animation ? { kind: 'animation', animation } : undefined;
  }

  /** The absolute link that opens this animation enlarged. */
  static href(id: string): string {
    return `${location.origin}${urlWith(id)}`;
  }

  provide(): this {
    return setContext(KEY, this);
  }
}

export const encounterMedia = () => getContext<EncounterMedia>(KEY);
