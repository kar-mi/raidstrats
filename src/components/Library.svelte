<script lang="ts">
  import type { Catalog, Game } from '../types';
  import { pad, raidPath } from '../lib/routes';
  import Glyph from './Glyph.svelte';
  import SampleNotice from './SampleNotice.svelte';

  let { catalog, game }: { catalog: Catalog; game: Game } = $props();
  let search = $state('');

  const allRaids = $derived(catalog.raids.filter(r => r.gameId === game.id));
  const term = $derived(search.trim().toLowerCase());
  const raids = $derived(allRaids.filter(r => `${r.name} ${r.encounters.map(e => e.name).join(' ')}`.toLowerCase().includes(term)));
  const encounterCount = $derived(allRaids.reduce((n, r) => n + r.encounters.length, 0));
</script>

<main id="main" class="library">
  <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">All games</a><span>/</span><span aria-current="page">{game.name}</span></nav>
  <section class="library-hero">
    <div class="hero-copy">
      <div class="eyebrow"><span class="small-rule"></span> YOUR RAID FIELD GUIDE</div>
      <h1>{game.name}<br/><span>Own the next pull.</span></h1>
      <p>{game.tagline}<br/>Your raid’s knowledge, all in one place.</p>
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
      <label class="search"><Glyph name="search" size={19}/><span class="sr-only">Search raids or encounters</span><input type="search" placeholder="Search raids or encounters…" bind:value={search}/></label>
    </div>
    <div class="results-heading"><span>{game.name} <span class="muted">/ {game.tagline}</span></span><span aria-live="polite">{raids.length} {raids.length === 1 ? 'raid' : 'raids'}</span></div>

    <div class="raid-grid">
      {#each raids as r, index (r.id)}
        <a class="raid-card" href={raidPath(r)}>
          <div class="card-art">
            {#if r.image}<img src={r.image} alt="" loading="lazy"/>{:else}<div class="art-placeholder"><Glyph name="logo" size={80}/></div>{/if}
            {#if r.sample}<span class="sample-badge">SAMPLE RAID</span>{/if}
            <span class="card-game">{game.name}</span>
          </div>
          <div class="card-content">
            <div class="card-meta"><span>{r.difficulty ?? 'Raid guide'}</span><span>{r.encounters.length} encounters</span></div>
            <h3>{r.name}</h3>
            <p>{r.description}</p>
            <div class="card-bottom"><span><Glyph name="book" size={16}/> Explore raid guide</span><span class="card-index">{pad(index + 1)}</span></div>
          </div>
        </a>
      {/each}
    </div>

    {#if !raids.length}
      <div class="empty-state">
        <Glyph name="search" size={30}/>
        <h3>{term ? 'No raids match your search.' : 'This field guide is still being written.'}</h3>
        <p>{term ? 'Try a different raid or encounter name.' : 'New raid plans will appear here when they are added.'}</p>
        {#if term}<button class="button secondary" onclick={() => (search = '')}>Clear search</button>{/if}
      </div>
    {/if}
    {#if allRaids.some(r => r.sample)}<SampleNotice/>{/if}
  </section>

  <section class="library-note">
    <Glyph name="logo" size={32}/>
    <div><h3>A shared plan makes all the difference.</h3><p>Encounter notes, strategy boards, and video references — ready when your group is.</p></div>
    <span class="eyebrow">LESS GUESSWORK. MORE PROGRESS.</span>
  </section>
</main>
