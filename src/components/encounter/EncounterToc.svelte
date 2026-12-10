<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { StrategyView } from '../../lib/StrategyView';

  /** `scroller`: the element that scrolls this TOC (its rail), so the active entry can be kept in view. */
  let { view, activeId, scroller, children }: { view: StrategyView; activeId?: string; scroller?: HTMLElement; children?: Snippet } = $props();
  let nav: HTMLElement;

  // Keep the active TOC entry visible inside the rail's own scroll area, without scrolling the page.
  $effect(() => {
    if (!activeId || !scroller) return;
    const link = nav.querySelector<HTMLElement>('[aria-current="location"]');
    if (!link || scroller.scrollHeight <= scroller.clientHeight) return;
    const top = link.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    if (top < scroller.scrollTop + 40) scroller.scrollTop = top - 40;
    else if (top + link.offsetHeight > scroller.scrollTop + scroller.clientHeight - 40) scroller.scrollTop = top + link.offsetHeight - scroller.clientHeight + 40;
  });
</script>

<div class="phase-nav">
  {@render children?.()}
  <span class="eyebrow">IN THIS STRATEGY</span>
  <nav aria-label="On this page" bind:this={nav}>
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

<style>
  .phase-nav {
    padding-bottom: 24px;
  }
  .phase-nav > .eyebrow {
    color: #728998;
    font-size: .6875rem;
    letter-spacing: .1em;
    margin-bottom: 15px;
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
    font-size: .8125rem;
    color: #91a7b5;
    line-height: 1.5;
    border-radius: 4px;
    border-left: 2px solid transparent;
  }
  .toc a:hover {
    background: #17232b;
    color: #d0e1e8;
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
  .toc-children a {
    font-size: .75rem;
    padding: 5px 10px 5px 12px;
    color: #7f96a4;
    line-height: 1.4;
    border-radius: 0 4px 4px 0;
    margin-left: -1px;
  }
  .toc-children a.active {
    color: #a3e3d0;
  }
  @media (max-width: 899px) {
    .toc-children {
      display: none;
    }
  }
</style>
