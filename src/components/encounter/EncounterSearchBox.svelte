<script lang="ts">
  import type { EncounterSearch, SearchKind } from '../../lib/EncounterSearch';
  import Glyph from '../ui/Glyph.svelte';

  /** The search box in the top right of every encounter page. `raidId` ranks the current raid's matches first. */
  let { search, raidId }: { search: EncounterSearch; raidId: string } = $props();

  const LABELS: Record<SearchKind, string> = { encounter: 'Encounter', mechanic: 'Mechanic', attack: 'Attack' };
  const listId = 'encounter-search-results';

  let query = $state('');
  let open = $state(false);
  let active = $state(0);
  let input = $state<HTMLInputElement>();
  let root = $state<HTMLElement>();
  const results = $derived(search.search(query, raidId));
  const showList = $derived(open && query.trim().length > 0);

  $effect(() => {
    results; // a new result list starts at its first row
    active = 0;
  });

  // "/" or Ctrl/⌘+K focuses the box from anywhere on the page, unless the reader is already typing somewhere.
  $effect(() => {
    const onkey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t?.closest('input, textarea, select, [contenteditable="true"]');
      if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        input?.focus();
        input?.select();
      }
    };
    window.addEventListener('keydown', onkey);
    return () => window.removeEventListener('keydown', onkey);
  });

  function go(href: string) {
    open = false;
    const url = new URL(href, location.href);
    // Same page and same anchor: the browser would do nothing, so scroll there ourselves.
    if (url.pathname === location.pathname && url.search === location.search && url.hash === location.hash) {
      document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView();
      return;
    }
    location.assign(href);
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' && results.length) { e.preventDefault(); open = true; active = (active + 1) % results.length; }
    else if (e.key === 'ArrowUp' && results.length) { e.preventDefault(); open = true; active = (active - 1 + results.length) % results.length; }
    else if (e.key === 'Enter' && showList && results[active]) { e.preventDefault(); go(results[active].href); }
    else if (e.key === 'Escape') {
      if (showList) open = false;
      else { query = ''; input?.blur(); }
    }
  }

  function onfocusout(e: FocusEvent) {
    if (!root?.contains(e.relatedTarget as Node | null)) open = false;
  }
</script>

<div class="encounter-search" bind:this={root} onfocusout={onfocusout}>
  <label class="search">
    <Glyph name="search" size={16}/>
    <span class="sr-only">Search encounters and mechanics</span>
    <input
      bind:this={input}
      bind:value={query}
      type="search"
      placeholder="Search mechanics…"
      autocomplete="off"
      spellcheck="false"
      role="combobox"
      aria-expanded={showList}
      aria-controls={listId}
      aria-autocomplete="list"
      aria-activedescendant={showList && results.length ? `${listId}-${active}` : undefined}
      onfocus={() => (open = true)}
      oninput={() => (open = true)}
      {onkeydown}
    />
    {#if !query}<kbd aria-hidden="true">/</kbd>{/if}
  </label>

  {#if showList}
    <div class="panel">
      {#if results.length}
        <ul id={listId} role="listbox" aria-label="Search results">
          {#each results as r, i (r.href)}
            <li id="{listId}-{i}" role="option" aria-selected={i === active}>
              <a href={r.href} class:active={i === active} tabindex="-1" onmouseenter={() => (active = i)} onclick={e => { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); go(r.href); } }}>
                <span class="title">{r.title}</span>
                <span class="meta"><span class="kind">{LABELS[r.kind]}</span>{r.context}</span>
              </a>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="empty" id={listId} role="status">No encounters or mechanics match “{query.trim()}”.</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  .encounter-search {
    position: relative;
    width: 300px;
  }
  /* Text input. */
  .search {
    display: flex;
    align-items: center;
    gap: 8px;
    height: var(--control-md);
    padding: 0 6px 0 10px;
    color: var(--fg-muted);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--bg-inset);
  }
  .search:focus-within {
    border-color: var(--accent-fg);
    box-shadow: inset 0 0 0 1px var(--accent-fg);
  }
  .search input {
    padding: 0;
    font-size: .875rem;
  }
  .search input::-webkit-search-cancel-button {
    filter: grayscale(1) brightness(.7);
  }
  kbd {
    font: inherit;
    font-size: .6875rem;
    line-height: 1;
    padding: 3px 5px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: inset 0 -1px 0 var(--border);
    background: var(--bg-subtle);
    color: var(--fg-muted);
  }
  /* Overlay menu. */
  .panel {
    position: absolute;
    top: calc(100% + 4px);
    right: 0;
    z-index: 15;
    width: min(420px, calc(100vw - 2 * var(--gutter)));
    max-height: min(440px, 70vh);
    overflow-y: auto;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--bg-overlay);
    box-shadow: var(--shadow-overlay);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 8px;
  }
  li a {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 8px;
    border-radius: var(--radius);
  }
  li a:hover,
  li a.active {
    background: var(--neutral-muted);
    color: inherit;
  }
  .title {
    font-size: .875rem;
    color: var(--fg);
  }
  .meta {
    font-size: .75rem;
    color: var(--fg-muted);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .kind {
    margin-right: 8px;
    font-weight: 600;
    color: var(--fg);
  }
  .empty {
    padding: 12px 16px;
    font-size: .8125rem;
  }
  @media (max-width: 899px) {
    .encounter-search {
      width: 100%;
    }
    .panel {
      left: 0;
      right: auto;
      width: 100%;
    }
  }
</style>
