<script lang="ts">
  import type { Diagram } from '../../types';
  import type { Media } from '../../lib/AnimationStates.svelte';
  import Glyph from '../ui/Glyph.svelte';

  let { diagram, onenlarge }: { diagram: Diagram; onenlarge: (media: Media) => void } = $props();
</script>

<figure class="diagram">
  <button class="diagram-image" onclick={() => onenlarge({ kind: 'image', ...diagram })} aria-label="Enlarge diagram: {diagram.caption}">
    <img src={diagram.src} alt={diagram.alt} loading="lazy"/>
    <span class="expand-icon"><Glyph name="expand" size={18}/></span>
  </button>
  <figcaption>{diagram.caption}<span>Click to enlarge</span></figcaption>
</figure>
