<script lang="ts">
  import type { Encounter, Raid } from '../../types';
  import type { StrategyView } from '../../lib/StrategyView';
  import { encounterPath, pad, raidPath } from '../../lib/routes';
  import Glyph from '../ui/Glyph.svelte';

  let { raid, encounter, view }: { raid: Raid; encounter: Encounter; view: StrategyView } = $props();
</script>

<aside class="guide-sidebar">
  <a class="sidebar-raid" href={raidPath(raid)}><Glyph name="logo" size={23}/>{raid.name}</a>
  <span class="eyebrow">ENCOUNTERS</span>
  <nav aria-label="Encounters">
    {#each raid.encounters as e, i (e.id)}
      {@const current = e.id === encounter.id}
      <a class={current ? 'selected' : ''} aria-current={current ? 'page' : undefined} href={encounterPath(raid, e)}><span>{pad(i + 1)}</span>{e.name}</a>
    {/each}
  </nav>
  <div class="phase-nav">
    <span class="eyebrow">IN THIS STRATEGY</span>
    <nav aria-label="On this page">
      <a href="#overview">Overview</a>
      {#if view.fightLayout}
        {#if view.attacks.length}<a href="#attacks">Basic attacks</a>{/if}
        {#if view.repeating.length}<a href="#repeating">Repeating mechanics</a>{/if}
        {#if view.timeline.length}<a href="#timeline">Fight timeline</a>{/if}
      {:else}
        {#each view.strategy.phases as p (p.id)}<a href="#phase-{p.id}">{p.title}</a>{/each}
      {/if}
      <a href="#resources">Videos & resources</a>
    </nav>
  </div>
</aside>
