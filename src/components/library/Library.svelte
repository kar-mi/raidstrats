<script lang="ts">
  import { untrack } from 'svelte';
  import type { Game } from '../../types';
  import type { CatalogIndex } from '../../lib/CatalogIndex';
  import { RaidSearch } from '../../lib/RaidSearch.svelte';
  import { pad, plural } from '../../lib/format';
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
  </section>

  <section aria-labelledby="library-heading">
    <div class="section-heading"><div><span class="eyebrow">THE FIELD GUIDE</span><h2 id="library-heading">{game.name} raids</h2></div></div>
    <div class="library-toolbar">
      <label class="search"><Glyph name="search" size={19}/><span class="sr-only">Search raids or encounters</span><input type="search" placeholder="Search raids or encounters…" bind:value={search.text}/></label>
    </div>
    {#if game.tagGroups?.length}
      <TagFilters groups={game.tagGroups} filters={search.filters} ontoggle={(g, t) => search.toggle(g, t)} onclear={() => search.clearFilters()}/>
    {/if}
    <div class="results-heading"><span>{game.name}{#if game.tagline} <span class="muted">/ {game.tagline}</span>{/if}</span><span aria-live="polite">{plural(raids.length, 'raid')}</span></div>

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
    <p>Encounter notes, strategy boards, and video references.</p>
  </section>
</main>

<style>
  .library-hero {
    border-bottom: 1px solid var(--line);
  }
  .hero-copy {
    padding: 60px 0 48px;
  }
  .hero-stats {
    display: flex;
    gap: 25px;
    margin-top: 31px;
    color: #899aa8;
    font-size: .8125rem;
    align-items: center;
  }
  .library-toolbar {
    display: flex;
    gap: 18px;
    align-items: center;
    padding: 18px 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  .search {
    display: flex;
    align-items: center;
    gap: 12px;
    color: #758b9b;
    max-width: 390px;
    width: 100%;
    border: 1px solid var(--line);
    padding: 0 14px;
    border-radius: 6px;
    background: #111820;
  }
  .search:focus-within {
    border-color: var(--accent);
  }
  .results-heading {
    display: flex;
    justify-content: space-between;
    margin: 25px 0 19px;
    font-size: .8125rem;
    color: #aebbc5;
    gap: 16px;
  }
  .results-heading .muted {
    color: #748795;
    margin-left: 8px;
  }
  .library-note {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 40px 0 50px;
    color: #749c92;
  }
  .empty-state {
    text-align: center;
    padding: 70px 20px;
    border: 1px dashed var(--line);
    border-radius: 8px;
  }
  .empty-state .button {
    margin-top: 20px;
  }
  @media (min-width: 1500px) {
    .hero-copy {
      padding: 65px 0;
    }
  }
  @media (max-width: 1050px) {
    .hero-stats {
      gap: 14px;
    }
    .results-heading .muted {
      display: none;
    }
  }
  @media (max-width: 760px) {
    .hero-copy {
      padding: 45px 0 35px;
    }
    .hero-stats {
      gap: 16px;
      flex-wrap: wrap;
    }
    .library-toolbar {
      align-items: stretch;
      flex-direction: column;
      gap: 12px;
    }
    .search {
      max-width: none;
    }
    .library-note {
      padding: 30px 0;
      gap: 15px;
    }
  }
</style>
