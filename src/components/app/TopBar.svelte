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

<style>
  .topbar {
    height: 88px;
    border-bottom: 1px solid var(--line);
    display: flex;
    align-items: center;
    gap: 70px;
    padding: 0 max(5%,calc((100vw - 1320px)/2));
    background: #0e141a;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 11px;
    font-size: 1.45rem;
    font-weight: 700;
    letter-spacing: -.055em;
    white-space: nowrap;
  }
  .brand-mark {
    color: var(--accent);
    display: flex;
  }
  .brand-light {
    font-weight: 400;
    color: #b6c3cd;
  }
  @media (max-width: 1050px) {
    .topbar {
      gap: 35px;
    }
  }
  @media (max-width: 760px) {
    .topbar {
      height: 72px;
      padding: 0 22px;
      gap: 20px;
      justify-content: space-between;
    }
    .brand {
      font-size: 1.25rem;
    }
  }
  .brand {
    min-width: 0;
  }
  .brand-sep {
    font-weight: 300;
    color: #4d5f6c;
    letter-spacing: 0;
    margin: 0 2px;
  }
  .brand-game {
    font-weight: 550;
    letter-spacing: -.03em;
    color: var(--accent);
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
