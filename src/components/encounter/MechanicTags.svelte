<script lang="ts">
  import type { Game } from '../../types';
  import { tagNames } from '../../lib/tags';

  /** The difficulty tags of a mechanic that only exists in some modes, e.g. "Hard". */
  let { game, tags }: { game: Game; tags?: string[] } = $props();
  const names = $derived(tagNames(game, tags));
</script>

{#each names as name}<span class="pill mode">{name} only</span>{/each}
