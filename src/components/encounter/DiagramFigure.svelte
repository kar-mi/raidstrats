<script lang="ts">
  import type { Diagram } from '../../types';
  import { encounterMedia } from '../../lib/EncounterMedia.svelte';
  import Glyph from '../ui/Glyph.svelte';

  let { diagram }: { diagram: Diagram } = $props();
  const media = encounterMedia();
</script>

<figure class="diagram">
  <button class="diagram-image" onclick={() => media.enlarge({ kind: 'image', ...diagram })} aria-label="Enlarge diagram: {diagram.caption}">
    <img src={diagram.src} alt={diagram.alt} loading="lazy"/>
    <span class="expand-icon"><Glyph name="expand" size={18}/></span>
  </button>
  <figcaption>{diagram.caption}<span>Click to enlarge</span></figcaption>
</figure>

<style>
  .diagram-image {
    display: block;
    background: var(--bg-inset);
    padding: 0;
    position: relative;
    width: 100%;
  }
  .diagram-image > img {
    width: 100%;
    max-height: 460px;
    object-fit: contain;
  }
  .expand-icon {
    position: absolute;
    right: 12px;
    bottom: 12px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--control-md);
    height: var(--control-md);
    background: var(--control-bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    color: var(--fg);
  }
  .diagram-image:hover .expand-icon {
    background: var(--control-bg-hover);
  }
</style>
