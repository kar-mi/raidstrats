<script lang="ts">
  import { untrack } from 'svelte';
  import type { Game } from '../../types';
  import type { CatalogIndex } from '../../lib/CatalogIndex';
  import { RaidSearch } from '../../lib/RaidSearch.svelte';
  import { pad } from '../../lib/routes';
  import { filtersToSearch } from '../../lib/tags';
  import Glyph from '../ui/Glyph.svelte';
  import RaidCard from './RaidCard.svelte';
  import TagFilters from './TagFilters.svelte';

  let { index, game }: { index: CatalogIndex; game: Game } = $props();

  // Links are full page loads, so the game never changes while this component is mounted.
  const allRaids = untrack(() => index.raidsFor(game.id));
  const search = new RaidSearch(allRaids, untrack(() => game), location.search, filters => {
    history.replaceState(history.state, '', `${location.pathname}${filtersToSearch(filters, location.search)}${location.hash}`);
  });
  const encounterCount = allRaids.reduce((n, r) => n + r.encounters.length, 0);
  const raids = $derived(search.results);
  const cleared = $derived(search.term && search.filtering ? 'search and filters' : search.term ? 'search' : 'filters');
</script>

<main id="main" class="library">
  <section class="library-hero">
    <div class="hero-copy">
      <div class="eyebrow"><span class="small-rule"></span> YOUR RAID FIELD GUIDE</div>
      <h1>{game.name}<br/><span>Raid guides</span></h1>
      <p>{#if game.tagline}{game.tagline}<br/>{/if}Mechanics and strategies for each encounter.</p>
      <div class="hero-stats">
        <span><strong>{pad(allRaids.length)}</strong> Raids</span>
        <span><strong>{pad(encounterCount)}</strong> Encounters</span>
        <span><Glyph name="book" size={16}/> A growing field guide</span>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="orbit orbit-three"></div>
      <div class="hero-cross"></div><div class="diamond diamond-back"></div><div class="diamond diamond-front"></div>
      <span class="art-coordinate coord-top">PREPARE / ADAPT / CLEAR</span>
      <span class="art-coordinate coord-bottom">THE RAID LIBRARY</span>
    </div>
  </section>

  <section aria-labelledby="library-heading">
    <div class="section-heading"><div><span class="eyebrow">THE FIELD GUIDE</span><h2 id="library-heading">{game.name} raids</h2></div><p>Choose your raid. Make a plan.</p></div>
    <div class="library-toolbar">
      <span class="field-label">Find your next encounter</span>
      <label class="search"><Glyph name="search" size={19}/><span class="sr-only">Search raids or encounters</span><input type="search" placeholder="Search raids or encounters…" bind:value={search.text}/></label>
    </div>
    {#if game.tagGroups?.length}
      <TagFilters groups={game.tagGroups} filters={search.filters} ontoggle={(g, t) => search.toggle(g, t)} onclear={() => search.clearFilters()}/>
    {/if}
    <div class="results-heading"><span>{game.name}{#if game.tagline} <span class="muted">/ {game.tagline}</span>{/if}</span><span aria-live="polite">{raids.length} {raids.length === 1 ? 'raid' : 'raids'}</span></div>

    <div class="raid-grid">
      {#each raids as r, i (r.id)}<RaidCard raid={r} {game} position={i + 1}/>{/each}
    </div>

    {#if !raids.length}
      <div class="empty-state">
        <Glyph name="search" size={30}/>
        {#if search.term || search.filtering}
          <h3>No raids match {search.term && search.filtering ? 'your search and filters' : search.term ? 'your search' : 'these filters'}.</h3>
          <p>Try a different raid or encounter name, or fewer filters.</p>
          <button class="button secondary" onclick={() => search.clearAll()}>Clear {cleared}</button>
        {:else}
          <h3>This field guide is still being written.</h3>
          <p>New raid plans will appear here when they are added.</p>
        {/if}
      </div>
    {/if}
  </section>

  <section class="library-note">
    <Glyph name="logo" size={32}/>
    <div><h3>A shared plan makes all the difference.</h3><p>Encounter notes, strategy boards, and video references — ready when your group is.</p></div>
    <span class="eyebrow">LESS GUESSWORK. MORE PROGRESS.</span>
  </section>
</main>
