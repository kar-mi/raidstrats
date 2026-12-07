import { getContext, setContext } from 'svelte';
import type { MechanicAnimation } from '../types';
import type { Choices } from './animation/FrameResolver';
import type { StrategyView } from './StrategyView';
import { formatVariation, parseVariation } from './variation';

export type Media = { kind: 'image'; src: string; alt: string; caption: string } | { kind: 'animation'; animation: MechanicAnimation; startKey?: string };

const KEY = Symbol('encounter-media');
/** The query parameter naming the enlarged animation, so the dialog can be linked to directly. */
const PARAM = 'mechanic';
/** The query parameter holding the enlarged animation's option choices, e.g. `breath.nw-se,tanks.v2`. */
const VARIATION = 'variation';

/** The current URL with `?mechanic=` set to `id` and `?variation=` to `variation` (each removed when empty). Keeps the other params and the hash. */
function urlWith(id: string | undefined, variation = ''): string {
  const params = new URLSearchParams(location.search);
  if (id) params.set(PARAM, id);
  else params.delete(PARAM);
  if (id && variation) params.set(VARIATION, variation);
  else params.delete(VARIATION);
  // Commas are valid in a query string; keep the variation readable.
  const search = params.toString().replaceAll('%2C', ',');
  return `${location.pathname}${search ? `?${search}` : ''}${location.hash}`;
}

/**
 * The encounter page's enlarged-media dialog, plus each animation's playback position and option choices,
 * shared between the inline view and its enlarged copy. An enlarged animation is mirrored in the URL
 * (`?mechanic=<id>&variation=<choices>`), so it can be linked to and Back closes it.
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
      history.pushState(history.state, '', this.#url(media.animation));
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

  /** Keeps `?variation=` in step with the open animation's choices, without adding a history entry. */
  replaceVariation(animation: MechanicAnimation): void {
    if (new URLSearchParams(location.search).get(PARAM) !== animation.id) return;
    const url = this.#url(animation);
    if (url !== `${location.pathname}${location.search}${location.hash}`) history.replaceState(history.state, '', url);
  }

  /** Opens or closes the dialog to match `?mechanic=` and `?variation=`, on load and on Back/Forward. Unknown ids are ignored. */
  syncFromUrl(view: StrategyView): void {
    const params = new URLSearchParams(location.search);
    const id = params.get(PARAM);
    const animation = id ? view.animation(id) : undefined;
    const variation = params.get(VARIATION);
    if (animation && variation !== null) this.choices[animation.id] = parseVariation(variation);
    this.pushed = false;
    this.media = animation ? { kind: 'animation', animation } : undefined;
  }

  /** The absolute link to this page (keeping `?strategy=`, not the dialog) scrolled to the element with this id. */
  static pageHref(anchor: string): string {
    const page = urlWith(undefined);
    return `${location.origin}${page.slice(0, page.length - location.hash.length)}#${anchor}`;
  }

  /** The absolute link that opens this animation enlarged, with its current choices. */
  href(animation: MechanicAnimation): string {
    return `${location.origin}${this.#url(animation)}`;
  }

  #url(animation: MechanicAnimation): string {
    return urlWith(animation.id, formatVariation(animation, this.choices[animation.id]));
  }

  provide(): this {
    return setContext(KEY, this);
  }
}

export const encounterMedia = () => getContext<EncounterMedia>(KEY);
