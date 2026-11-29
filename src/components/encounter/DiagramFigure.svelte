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
    background: #101820;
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
    right: 14px;
    bottom: 14px;
    background: #1c2a34;
    border: 1px solid #455a67;
    border-radius: 5px;
    padding: 8px;
    display: flex;
    color: #c8d7df;
  }
</style>
