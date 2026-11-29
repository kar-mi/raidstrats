<script lang="ts">
  import type { Encounter, Game, Raid, Strategy } from '../../types';
  import { AnimationStates, type Media } from '../../lib/AnimationStates.svelte';
  import { ScrollSpy } from '../../lib/ScrollSpy.svelte';
  import { StrategyView } from '../../lib/StrategyView';
  import { encounterPath, raidPath } from '../../lib/routes';
  import { resolveTags } from '../../lib/tags';
  import SampleNotice from '../ui/SampleNotice.svelte';
  import AttackGrid from './AttackGrid.svelte';
  import EncounterSidebar from './EncounterSidebar.svelte';
  import FightTimeline from './FightTimeline.svelte';
  import MediaDialog from './MediaDialog.svelte';
  import Overview from './Overview.svelte';
  import PhaseList from './PhaseList.svelte';
  import RepeatingMechanics from './RepeatingMechanics.svelte';
  import Resources from './Resources.svelte';
  import StrategyBar from './StrategyBar.svelte';

  // App re-mounts this component (via {#key}) whenever the encounter changes.
  let { raid, encounter, game }: { raid: Raid; encounter: Encounter; game: Game } = $props();

  const fromUrl = (): Strategy => encounter.strategies.find(s => s.id === new URLSearchParams(location.search).get('strategy')) ?? encounter.strategies[0];
  let strategy = $state.raw(fromUrl());
  let media = $state.raw<Media>();
  const states = new AnimationStates();
  const view = $derived(new StrategyView(strategy));
  const spy = new ScrollSpy();
  $effect(() => spy.observe(view.tocIds));
  const paused = $derived(media?.kind === 'animation');
  const enlarge = (m: Media) => (media = m);
  // The first tag group (e.g. Type) labels the raid in the eyebrow.
  const raidType = $derived(resolveTags(game, raid.tags)[0]?.tag.name);

  $effect(() => {
    const pop = () => { strategy = fromUrl(); };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  });

  $effect(() => {
    strategy; // re-run after switching strategy so #phase-… deep links still land
    if (location.hash) requestAnimationFrame(() => { try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch {} });
  });

  function selectStrategy(id: string) {
    strategy = encounter.strategies.find(s => s.id === id)!;
    history.pushState(null, '', `${encounterPath(raid, encounter)}?strategy=${id}`);
  }
</script>

<main id="main" class="encounter-page">
  <div class="guide-layout">
    <EncounterSidebar {raid} {encounter} {view} activeId={spy.active}/>

    <article class="guide-content">
      <div class="eyebrow">ENCOUNTER GUIDE <span class="eyebrow-divider">/</span> {raidType ?? raid.difficulty ?? 'Raid'}</div>
      <h1>{encounter.name}</h1>
      <p class="encounter-subtitle">{encounter.subtitle}</p>
      <StrategyBar {encounter} {game} {view} onselect={selectStrategy}/>
      {#if raid.sample}<SampleNotice/>{/if}

      <Overview {strategy} onenlarge={enlarge}/>

      {#if view.fightLayout}
        {#if view.attacks.length}<AttackGrid attacks={view.attacks} onenlarge={enlarge}/>{/if}
        {#if view.repeating.length}<RepeatingMechanics phases={view.repeating} {states} {paused} onenlarge={enlarge}/>{/if}
        {#if view.timeline.length}<FightTimeline {view} {states} {paused} onenlarge={enlarge}/>{/if}
      {:else}
        <PhaseList phases={strategy.phases} {states} {paused} onenlarge={enlarge}/>
      {/if}

      <Resources {strategy} sample={raid.sample}/>
      <a class="back-library" href={raidPath(raid)}>Back to {raid.name}</a>
    </article>
  </div>

  <MediaDialog bind:media {states}/>
</main>

<style>
  .guide-layout {
    display: grid;
    grid-template-columns: 245px minmax(0,1fr);
    gap: 52px;
    align-items: start;
  }
  .guide-content {
    max-width: 900px;
    padding: 8px 0 60px;
  }
  .encounter-subtitle {
    font-size: .9375rem;
  }
  .eyebrow-divider {
    color: #526779;
  }
  .back-library {
    display: inline-block;
    font-size: .875rem;
    color: var(--accent);
    margin-top: 35px;
  }
  @media (max-width: 1050px) {
    .guide-layout {
      grid-template-columns: 205px minmax(0,1fr);
      gap: 30px;
    }
  }
  @media (max-width: 760px) {
    .guide-layout {
      display: flex;
      flex-direction: column;
      gap: 22px;
    }
    .guide-content {
      width: 100%;
      padding-top: 0;
    }
    .guide-content > .eyebrow {
      font-size: .625rem;
    }
  }
</style>
