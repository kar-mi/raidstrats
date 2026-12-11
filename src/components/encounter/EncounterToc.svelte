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
  <span class="eyebrow">In this strategy</span>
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
    padding: 0 8px;
    margin-bottom: 6px;
  }
  .toc,
  .toc-children {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .toc a {
    position: relative;
    display: block;
    padding: 5px 8px;
    margin-left: 8px;
    font-size: .8125rem;
    color: var(--fg-muted);
    line-height: 1.4;
    border-radius: var(--radius);
  }
  .toc a:hover {
    background: var(--neutral-muted);
    color: var(--fg);
  }
  .toc a.inside {
    color: var(--fg);
  }
  .toc a.active {
    color: var(--fg);
    font-weight: 600;
    background: var(--neutral-muted);
  }
  .toc a.active::after {
    content: '';
    position: absolute;
    left: -8px;
    top: calc(50% - 10px);
    width: 4px;
    height: 20px;
    border-radius: var(--radius);
    background: var(--accent-emphasis);
  }
  .toc-children {
    margin: 1px 0 4px 16px;
    padding-left: 4px;
    border-left: 1px solid var(--border-muted);
  }
  .toc-children a {
    font-size: .75rem;
    padding: 4px 8px;
    margin-left: 4px;
  }
  .toc-children a.active::after {
    left: -9px;
    width: 3px;
    top: calc(50% - 8px);
    height: 16px;
  }
  @media (max-width: 899px) {
    .toc-children {
      display: none;
    }
  }
</style>
