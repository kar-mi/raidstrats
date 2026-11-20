<script lang="ts">
  import type { Catalog, Encounter, Raid } from '../types';
  import { raidPath } from '../lib/routes';
  let { raid, catalog, encounter }: { raid: Raid; catalog: Catalog; encounter?: Encounter } = $props();
</script>

<nav class="breadcrumbs" aria-label="Breadcrumb">
  <a href="/">All games</a><span>/</span>
  <a href="/games/{raid.gameId}">{catalog.games.find(g => g.id === raid.gameId)?.name}</a><span>/</span>
  {#if encounter}
    <a href={raidPath(raid)}>{raid.name}</a><span>/</span><span aria-current="page">{encounter.name}</span>
  {:else}
    <span aria-current="page">{raid.name}</span>
  {/if}
</nav>
