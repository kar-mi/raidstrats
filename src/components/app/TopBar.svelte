<script lang="ts">
  import type { Game } from '../../types';

  let { home, game }: { home: string; game?: Game } = $props();
</script>

<header class="topbar">
  <a class="brand" href={home} aria-label={game ? `RaidStrats ${game.name} home` : 'RaidStrats home'}>
    <span>raid<span class="brand-light">strats</span></span>
    {#if game}<span class="brand-sep" aria-hidden="true">—</span><span class="brand-game">{game.name}</span>{/if}
  </a>
</header>

<style>
  .topbar {
    height: 64px;
    border-bottom: 1px solid var(--line);
    display: flex;
    align-items: center;
    gap: 40px;
    padding: 0 var(--page-pad);
    background: #0e141a;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 11px;
    font-size: 1.35rem;
    font-weight: 700;
    letter-spacing: -.055em;
    white-space: nowrap;
  }
  .brand-light {
    font-weight: 400;
    color: #b6c3cd;
  }
  @media (max-width: 899px) {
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
