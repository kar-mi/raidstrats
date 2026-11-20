<script lang="ts">
  import type { Catalog, Raid } from '../types';
  import { encounterPath, pad } from '../lib/routes';
  import { tagNames } from '../lib/tags';
  import SampleNotice from './SampleNotice.svelte';

  let { raid, catalog }: { raid: Raid; catalog: Catalog } = $props();
  const game = $derived(catalog.games.find(g => g.id === raid.gameId)!);
  const tags = $derived(tagNames(game, raid.tags));
</script>

<main id="main" class="raid-page">
  <section class="raid-banner">
    {#if raid.image}<img src={raid.image} alt=""/>{/if}
    <div>
      <span class="eyebrow">{game.name} / RAID GUIDE</span>
      <h1>{raid.name}</h1>
      <p>{raid.description}</p>
      <span class="pills">{#each tags.length ? tags : [raid.difficulty ?? 'Raid guide'] as t}<span class="pill">{t}</span>{/each}</span><span class="banner-count">{raid.encounters.length} encounters</span>
    </div>
  </section>
  {#if raid.sample}<SampleNotice/>{/if}
  <div class="section-heading"><div><span class="eyebrow">ONE PULL AT A TIME</span><h2>Encounters</h2></div><p>Read the plan before you step inside.</p></div>
  <div class="encounter-list">
    {#each raid.encounters as e, i (e.id)}
      <a href={encounterPath(raid, e)}>
        <span class="encounter-number">{pad(i + 1)}</span>
        <div><h3>{e.name}</h3><p>{e.subtitle}</p></div>
        <span class="encounter-strategies">{e.strategies.length} {e.strategies.length === 1 ? 'strategy' : 'strategies'}</span>
        <span class="read-guide">Read guide</span>
      </a>
    {/each}
  </div>
</main>
