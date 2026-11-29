<script lang="ts">
  import type { Game } from '../../types';
  import Glyph from '../ui/Glyph.svelte';

  let { home, game }: { home: string; game?: Game } = $props();
</script>

<header class="topbar">
  <a class="brand" href={home} aria-label={game ? `RaidStrats ${game.name} home` : 'RaidStrats home'}>
    <span class="brand-mark"><Glyph name="logo" size={29}/></span><span>raid<span class="brand-light">strats</span></span>
    {#if game}<span class="brand-sep" aria-hidden="true">—</span><span class="brand-game">{game.name}</span>{/if}
  </a>
</header>
