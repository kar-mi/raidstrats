<script lang="ts">
  import type { Encounter, Raid } from '../../types';
  import type { StrategyView } from '../../lib/StrategyView';
  import { pad } from '../../lib/format';
  import { encounterPath, raidPath } from '../../lib/routes';
  import Glyph from '../ui/Glyph.svelte';

  let { raid, encounter, view, activeId }: { raid: Raid; encounter: Encounter; view: StrategyView; activeId?: string } = $props();
  let aside: HTMLElement;

  // Keep the active TOC entry visible inside the sidebar's own scroll area, without scrolling the page.
  $effect(() => {
    if (!activeId) return;
    const link = aside.querySelector<HTMLElement>('[aria-current="location"]');
    if (!link || aside.scrollHeight <= aside.clientHeight) return;
    const top = link.getBoundingClientRect().top - aside.getBoundingClientRect().top + aside.scrollTop;
    if (top < aside.scrollTop + 40) aside.scrollTop = top - 40;
    else if (top + link.offsetHeight > aside.scrollTop + aside.clientHeight - 40) aside.scrollTop = top + link.offsetHeight - aside.clientHeight + 40;
  });
</script>

<aside class="guide-sidebar" bind:this={aside}>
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
      <ul class="toc">
        {#each view.toc as entry (entry.id)}
          {@const inside = entry.children?.some(c => c.id === activeId)}
          <li>
            <a href="#{entry.id}" class:active={entry.id === activeId} class:inside aria-current={entry.id === activeId ? 'location' : undefined}>{entry.label}</a>
            {#if entry.children?.length}
              <ul class="toc-children">
                {#each entry.children as child (child.id)}
                  <li><a href="#{child.id}" class:active={child.id === activeId} aria-current={child.id === activeId ? 'location' : undefined}>{child.label}</a></li>
                {/each}
              </ul>
            {/if}
          </li>
        {/each}
      </ul>
    </nav>
  </div>
</aside>

<style>
  .guide-sidebar {
    position: sticky;
    top: 28px;
    padding-right: 23px;
    border-right: 1px solid var(--line);
    min-height: min(650px, calc(100vh - 56px));
    max-height: calc(100vh - 56px);
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: #2c3a46 transparent;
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
  .phase-nav {
    padding-bottom: 24px;
  }
  .toc,
  .toc-children {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .toc a {
    display: block;
    padding: 9px 10px;
    border-left: 2px solid transparent;
  }
  .toc a.inside {
    color: #c8d7df;
  }
  .toc a.active {
    color: #a3e3d0;
    background: #16262a;
    border-left-color: #87ddc7;
  }
  .toc-children {
    margin: 2px 0 6px 10px;
    border-left: 1px solid #22303a;
  }
  .guide-sidebar .toc-children a {
    font-size: .75rem;
    padding: 5px 10px 5px 12px;
    color: #7f96a4;
    line-height: 1.4;
    border-radius: 0 4px 4px 0;
    margin-left: -1px;
  }
  .guide-sidebar .toc-children a.active {
    color: #a3e3d0;
  }
  @media (max-width: 760px) {
    .guide-sidebar {
      position: static;
      min-height: 0;
      padding: 0 0 16px;
      border-right: 0;
      border-bottom: 1px solid var(--line);
      width: 100%;
      max-height: none;
      overflow-y: visible;
    }
    .phase-nav {
      padding-bottom: 0;
    }
    .toc-children {
      display: none;
    }
    .sidebar-raid,
    .guide-sidebar > .eyebrow,
    .phase-nav,
    .guide-sidebar nav,
    .toc {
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
