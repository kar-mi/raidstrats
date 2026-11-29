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

<style>
  .guide-sidebar {
    position: sticky;
    top: 28px;
    padding-right: 23px;
    border-right: 1px solid var(--line);
    min-height: 650px;
  }
  .sidebar-raid {
    display: flex;
    gap: 10px;
    align-items: center;
    font-size: .9375rem;
    font-weight: 550;
    margin: 9px 0 35px;
    color: #ccdadf;
  }
  .guide-sidebar > .eyebrow,
  .phase-nav > .eyebrow {
    color: #728998;
    font-size: .6875rem;
    letter-spacing: .1em;
    margin-bottom: 15px;
  }
  .guide-sidebar nav {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .guide-sidebar nav a {
    font-size: .8125rem;
    padding: 12px 10px;
    color: #91a7b5;
    line-height: 1.5;
    border-radius: 4px;
  }
  .guide-sidebar nav a.selected {
    background: #1b302c;
    color: #a3e3d0;
    border-left: 2px solid #87ddc7;
  }
  .guide-sidebar nav a:hover {
    background: #17232b;
    color: #d0e1e8;
  }
  .guide-sidebar nav a span {
    margin-right: 11px;
    color: #6c8792;
    font-size: .75rem;
  }
  .phase-nav {
    margin-top: 35px;
  }
  .phase-nav nav a {
    padding: 9px 10px;
  }
  @media (max-width: 760px) {
    .guide-sidebar {
      position: static;
      min-height: 0;
      padding: 0 0 16px;
      border-right: 0;
      border-bottom: 1px solid var(--line);
      width: 100%;
    }
    .sidebar-raid,
    .guide-sidebar > .eyebrow,
    .phase-nav,
    .guide-sidebar nav {
      flex-direction: row;
      overflow-x: auto;
      gap: 9px;
      padding: 3px;
    }
    .guide-sidebar nav a {
      white-space: nowrap;
      border: 1px solid var(--line);
      padding: 10px;
    }
    .guide-sidebar nav a.selected {
      border: 1px solid #426b5d;
    }
    .guide-sidebar nav a span {
      display: none;
    }
  }
</style>
