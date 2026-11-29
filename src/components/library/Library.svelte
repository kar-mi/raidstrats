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

<style>
  .library-hero {
    display: flex;
    position: relative;
    align-items: center;
    min-height: 400px;
    border-bottom: 1px solid var(--line);
    overflow: hidden;
  }
  .hero-copy {
    padding: 60px 0 48px;
    z-index: 1;
    flex: 1;
  }
  .hero-stats {
    display: flex;
    gap: 25px;
    margin-top: 31px;
    color: #899aa8;
    font-size: .8125rem;
    align-items: center;
  }
  .hero-art {
    position: relative;
    width: 40%;
    height: 330px;
    opacity: .85;
    background: radial-gradient(ellipse at center,#29534d30,transparent 68%);
  }
  .orbit {
    position: absolute;
    border: 1px solid #48716740;
    border-radius: 50%;
    left: 50%;
    top: 50%;
    transform: translate(-50%,-50%);
  }
  .orbit-one {
    width: 280px;
    height: 280px;
  }
  .orbit-two {
    width: 220px;
    height: 220px;
    border-style: dashed;
  }
  .orbit-three {
    width: 340px;
    height: 340px;
    border-color: #3f5e5525;
  }
  .hero-cross {
    position: absolute;
    inset: 8% 0;
    background: linear-gradient(90deg,transparent calc(50% - .5px),#45675c35 50%,transparent calc(50% + .5px)),linear-gradient(0deg,transparent calc(50% - .5px),#45675c35 50%,transparent calc(50% + .5px));
  }
  .diamond {
    position: absolute;
    width: 113px;
    height: 113px;
    left: 50%;
    top: 50%;
    border: 1px solid #85c9b2;
    transform: translate(-50%,-50%) rotate(45deg);
    background: linear-gradient(135deg,#2f625a77,#182e3077);
    box-shadow: 0 0 60px #7bd9bd09;
  }
  .diamond-front:after {
    content: '';
    position: absolute;
    inset: 20px;
    border: 1px solid #85c9b250;
  }
  .diamond-back {
    width: 160px;
    height: 160px;
    border-color: #69b49e40;
    background: transparent;
  }
  .art-coordinate {
    font-size: .625rem;
    letter-spacing: .2em;
    position: absolute;
    color: #6d978b;
    left: 50%;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .coord-top {
    top: 12px;
  }
  .coord-bottom {
    bottom: 10px;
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
    margin-left: auto;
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
  .library-note > .eyebrow {
    margin-left: auto;
    color: #687e86;
    font-size: .625rem;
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
    .library-hero {
      min-height: 440px;
    }
    .hero-copy {
      padding: 65px 0;
    }
  }
  @media (max-width: 1050px) {
    .hero-art {
      width: 33%;
      transform: scale(.85);
    }
    .hero-stats {
      gap: 14px;
    }
    .library-note > .eyebrow {
      display: none;
    }
    .results-heading .muted {
      display: none;
    }
  }
  @media (max-width: 760px) {
    .library-hero {
      min-height: 0;
    }
    .hero-copy {
      padding: 45px 0 35px;
    }
    .hero-art {
      display: none;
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
