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
      <h1>{game.name}<br/><span>Raid guides</span></h1>
      <p>{#if game.tagline}{game.tagline}<br/>{/if}Mechanics and strategies for each encounter.</p>
      <div class="hero-stats">
        <span><strong>{pad(allRaids.length)}</strong> Raids</span>
        <span><strong>{pad(encounterCount)}</strong> Encounters</span>
        <span><Glyph name="book" size={16}/> In progress</span>
      </div>
    </div>
  </section>

  <section aria-labelledby="library-heading">
    <div class="section-heading"><div><h2 id="library-heading">{game.name} raids</h2></div></div>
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
    <p>Encounter notes, strategy boards, and video references.</p>
  </section>
</main>

<style>
  .library-hero {
    border-bottom: 1px solid var(--border-muted);
  }
  .hero-copy {
    padding: 48px 0 40px;
  }
  .hero-stats {
    display: flex;
    gap: 16px;
    margin-top: 24px;
    color: var(--fg-muted);
    font-size: .875rem;
    align-items: center;
  }
  .library-toolbar {
    display: flex;
    gap: 16px;
    align-items: center;
    padding: 0 0 12px;
  }
  /* Large text input. */
  .search {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--fg-muted);
    max-width: 420px;
    width: 100%;
    height: 40px;
    padding: 0 12px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--bg-inset);
  }
  .search:focus-within {
    border-color: var(--accent-fg);
    box-shadow: inset 0 0 0 1px var(--accent-fg);
  }
  .results-heading {
    display: flex;
    justify-content: space-between;
    margin: 16px 0 12px;
    font-size: .875rem;
    font-weight: 600;
    color: var(--fg);
    gap: 16px;
  }
  .results-heading .muted {
    color: var(--fg-muted);
    font-weight: 400;
    margin-left: 8px;
  }
  .library-note {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 32px 0 40px;
    color: var(--fg-muted);
  }
  /* Blankslate. */
  .empty-state {
    text-align: center;
    padding: 64px 20px;
    border: 1px dashed var(--border);
    border-radius: var(--radius);
  }
  .empty-state .button {
    margin-top: 16px;
  }
  .hero-copy p {
    max-width: var(--measure);
  }
  @media (max-width: 899px) {
    .hero-copy {
      padding: 40px 0 32px;
    }
    .hero-stats {
      gap: 12px;
      flex-wrap: wrap;
    }
    .search {
      max-width: none;
    }
    .results-heading .muted {
      display: none;
    }
  }
</style>
