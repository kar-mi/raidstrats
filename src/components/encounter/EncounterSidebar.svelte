<script lang="ts">
  import type { Encounter, Raid } from '../../types';
  import { pad } from '../../lib/format';
  import { encounterPath, gamePath } from '../../lib/routes';

  let { raid, encounter }: { raid: Raid; encounter: Encounter } = $props();
</script>

<div class="encounter-nav">
  <a class="all-raids" href={gamePath(raid.gameId)}>← All raids</a>
  <p class="sidebar-raid">{raid.name}</p>
  <span class="eyebrow">Encounters</span>
  <nav aria-label="Encounters">
    {#each raid.encounters as e, i (e.id)}
      {@const current = e.id === encounter.id}
      <a class={current ? 'selected' : ''} aria-current={current ? 'page' : undefined} href={encounterPath(raid, e)}><span>{pad(i + 1)}</span>{e.name}</a>
    {/each}
  </nav>
</div>

<style>
  .encounter-nav {
    margin-bottom: 32px;
  }
  .all-raids {
    display: inline-block;
    font-size: .75rem;
    color: var(--fg-muted);
  }
  .all-raids:hover {
    color: var(--accent-fg);
  }
  .sidebar-raid {
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.4;
    margin: 8px 0 24px;
    color: var(--fg);
  }
  .eyebrow {
    padding: 0 8px;
    margin-bottom: 6px;
  }
  nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  /* NavList item: compact row; the current page gets a fill and a short accent bar. */
  nav a {
    position: relative;
    display: flex;
    align-items: center;
    min-height: var(--control-md);
    padding: 6px 8px;
    margin-left: 8px;
    font-size: .875rem;
    color: var(--fg);
    line-height: 1.4;
    border-radius: var(--radius);
  }
  nav a:hover {
    background: var(--neutral-muted);
    color: var(--fg);
  }
  nav a.selected {
    background: var(--neutral-muted);
    font-weight: 600;
  }
  nav a.selected::after {
    content: '';
    position: absolute;
    left: -8px;
    top: calc(50% - 12px);
    width: 4px;
    height: 24px;
    border-radius: var(--radius);
    background: var(--accent-emphasis);
  }
  nav a span {
    margin-right: 8px;
    color: var(--fg-subtle);
    font-size: .75rem;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
  }
  @media (max-width: 899px) {
    .encounter-nav {
      margin-bottom: 16px;
    }
    .sidebar-raid {
      margin-bottom: 16px;
    }
  }
</style>
