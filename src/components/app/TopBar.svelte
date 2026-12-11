<script lang="ts">
  import type { Game } from '../../types';
  import { currentTheme, setTheme } from '../../lib/theme';
  import Glyph from '../ui/Glyph.svelte';

  let { home, game }: { home: string; game?: Game } = $props();

  let theme = $state(currentTheme());
  const next = $derived(theme === 'dark' ? 'light' : 'dark');

  function toggleTheme() {
    theme = next;
    setTheme(theme);
  }
</script>

<header class="topbar">
  <a class="brand" href={home} aria-label={game ? `RaidStrats ${game.name} home` : 'RaidStrats home'}>
    <span>raid<span class="brand-light">strats</span></span>
    {#if game}<span class="brand-sep" aria-hidden="true">—</span><span class="brand-game">{game.name}</span>{/if}
  </a>
  <button class="icon-button theme-toggle" onclick={toggleTheme} aria-label="Switch to {next} theme" title="Switch to {next} theme"><Glyph name={theme === 'dark' ? 'sun' : 'moon'} size={18}/></button>
</header>

<style>
  .topbar {
    height: 56px;
    border-bottom: 1px solid var(--border-muted);
    display: flex;
    align-items: center;
    gap: 40px;
    padding: 0 var(--page-pad);
    background: var(--bg-inset);
  }
  .theme-toggle {
    margin-left: auto;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    font-size: 1rem;
    font-weight: 600;
    white-space: nowrap;
  }
  .brand-light {
    font-weight: 400;
    color: var(--fg-muted);
  }
  .brand-sep {
    color: var(--fg-subtle);
    font-weight: 400;
  }
  .brand-game {
    font-weight: 400;
    color: var(--fg-muted);
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
