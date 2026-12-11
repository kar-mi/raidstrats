<script lang="ts">
  import { untrack } from 'svelte';
  import type { Encounter, Game, Raid, Strategy } from '../../types';
  import type { CatalogIndex } from '../../lib/CatalogIndex';
  import { EncounterSearch } from '../../lib/EncounterSearch';
  import { EncounterMedia } from '../../lib/EncounterMedia.svelte';
  import { ScrollSpy } from '../../lib/ScrollSpy.svelte';
  import { StrategyView } from '../../lib/StrategyView';
  import { encounterPath, gamePath } from '../../lib/routes';
  import { resolveTags } from '../../lib/tags';
  import AttackGrid from './AttackGrid.svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import EncounterPager from './EncounterPager.svelte';
  import EncounterSearchBox from './EncounterSearchBox.svelte';
  import EncounterSidebar from './EncounterSidebar.svelte';
  import EncounterToc from './EncounterToc.svelte';
  import FightTimeline from './FightTimeline.svelte';
  import MediaDialog from './MediaDialog.svelte';
  import Overview from './Overview.svelte';
  import PhaseList from './PhaseList.svelte';
  import RepeatingMechanics from './RepeatingMechanics.svelte';
  import Resources from './Resources.svelte';
  import StrategyBar from './StrategyBar.svelte';

  // App re-mounts this component (via {#key}) whenever the encounter changes.
  let { index, raid, encounter, game }: { index: CatalogIndex; raid: Raid; encounter: Encounter; game: Game } = $props();
  // Searches every encounter of this game, not just this raid.
  const search = $derived(new EncounterSearch(index.raidsFor(game.id)));

  const fromUrl = (): Strategy => encounter.strategies.find(s => s.id === new URLSearchParams(location.search).get('strategy')) ?? encounter.strategies[0];
  let strategy = $state.raw(fromUrl());
  const view = $derived(new StrategyView(strategy));
  const spy = new ScrollSpy();
  $effect(() => spy.observe(view.tocIds));
  const media = new EncounterMedia().provide();
  media.syncFromUrl(untrack(() => view)); // ?mechanic= deep link
  // The first tag group (e.g. Type) labels the raid in the eyebrow.
  const raidType = $derived(resolveTags(game, raid.tags)[0]?.tag.name);
  // Desktop: the strategy picker and TOC get their own right rail. Narrower: both fold into the left rail / inline bar.
  const wide = new MediaQuery('min-width: 1280px');
  let leftRail = $state<HTMLElement>();
  let rightScroll = $state<HTMLElement>();

  $effect(() => {
    const pop = () => { strategy = fromUrl(); media.syncFromUrl(new StrategyView(strategy)); };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  });

  $effect(() => {
    strategy; // re-run after switching strategy so #phase-… deep links still land
    if (location.hash) requestAnimationFrame(() => { try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch {} });
  });

  function selectStrategy(id: string) {
    media.media = undefined; // the new URL below drops ?mechanic=
    strategy = encounter.strategies.find(s => s.id === id)!;
    history.pushState(null, '', `${encounterPath(raid, encounter)}?strategy=${id}`);
  }
</script>

<main id="main" class="encounter-page">
  <div class="guide-layout" class:wide={wide.current}>
    <aside class="guide-rail rail-left" bind:this={leftRail}>
      <EncounterSidebar {raid} {encounter}/>
      {#if !wide.current}<EncounterToc {view} activeId={spy.active} scroller={leftRail}/>{/if}
    </aside>

    <article class="guide-content">
      <div class="guide-top">
        <div class="eyebrow">Encounter guide <span class="eyebrow-divider">·</span> {raidType ?? raid.difficulty ?? 'Raid'}</div>
        <div class="guide-tools">
          <EncounterSearchBox {search} raidId={raid.id}/>
          <EncounterPager {raid} {encounter} compact/>
        </div>
      </div>
      <h1>{encounter.name}</h1>
      <p class="encounter-subtitle">{encounter.subtitle}</p>
      {#if !wide.current}<StrategyBar {encounter} {game} {view} onselect={selectStrategy}/>{/if}

      <Overview {strategy}/>

      {#if view.fightLayout}
        {#if view.attacks.length}<AttackGrid attacks={view.attacks} {game}/>{/if}
        {#if view.repeating.length}<RepeatingMechanics phases={view.repeating} all={strategy.phases} {game}/>{/if}
        {#if view.timeline.length}<FightTimeline {view} {game}/>{/if}
      {:else}
        <PhaseList phases={strategy.phases} {game}/>
      {/if}

      <Resources {strategy}/>
      <EncounterPager {raid} {encounter}/>
      <a class="back-library" href={gamePath(raid.gameId)}>Back to all raids</a>
    </article>

    {#if wide.current}
      <aside class="guide-rail rail-right" aria-label="Strategy">
        <StrategyBar {encounter} {game} {view} onselect={selectStrategy} rail/>
        <div class="rail-scroll" bind:this={rightScroll}>
          <EncounterToc {view} activeId={spy.active} scroller={rightScroll}/>
        </div>
      </aside>
    {/if}
  </div>

  <MediaDialog/>
</main>

<style>
  .guide-layout {
    display: grid;
    grid-template-columns: var(--rail-left) minmax(0,1fr);
    gap: 48px;
    align-items: start;
  }
  .guide-layout.wide {
    grid-template-columns: var(--rail-left) minmax(0,1fr) var(--rail-right);
  }
  .guide-rail {
    position: sticky;
    top: 24px;
    max-height: calc(100vh - 48px);
    scrollbar-width: thin;
    scrollbar-color: var(--control-bg-hover) transparent;
  }
  .rail-left {
    padding-right: 16px;
    border-right: 1px solid var(--border-muted);
    min-height: min(650px, calc(100vh - 48px));
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .rail-right {
    display: flex;
    flex-direction: column;
    padding-left: 16px;
    border-left: 1px solid var(--border-muted);
  }
  .rail-scroll {
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: inherit;
    scrollbar-color: inherit;
  }
  .guide-content {
    padding: 0 0 56px;
  }
  .guide-content > h1,
  .encounter-subtitle {
    max-width: var(--measure);
  }
  .encounter-subtitle {
    font-size: 1rem;
  }
  .guide-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    min-height: 32px;
  }
  .guide-tools {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .eyebrow-divider {
    color: var(--fg-subtle);
  }
  .back-library {
    display: inline-block;
    font-size: .875rem;
    color: var(--accent-fg);
    margin-top: 32px;
  }
  .back-library:hover {
    text-decoration: underline;
  }
  @media (max-width: 1100px) {
    .guide-layout {
      grid-template-columns: 220px minmax(0,1fr);
      gap: 32px;
    }
  }
  @media (max-width: 899px) {
    .guide-layout {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .rail-left {
      position: static;
      min-height: 0;
      max-height: none;
      overflow-y: visible;
      padding: 0 0 16px;
      border-right: 0;
      border-bottom: 1px solid var(--border-muted);
      width: 100%;
    }
    .guide-content {
      width: 100%;
      padding-top: 0;
    }
    .guide-top {
      flex-wrap: wrap;
    }
    .guide-tools {
      flex: 1 1 100%;
      order: -1;
      margin-bottom: 12px;
    }
  }
</style>
