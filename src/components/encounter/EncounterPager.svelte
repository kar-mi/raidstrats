<script lang="ts">
  import type { Encounter, Raid } from '../../types';
  import { pad } from '../../lib/format';
  import { encounterPath } from '../../lib/routes';

  /** `compact`: the small stepper beside the title; otherwise the previous/next cards at the end of the guide. */
  let { raid, encounter, compact = false }: { raid: Raid; encounter: Encounter; compact?: boolean } = $props();
  const i = $derived(raid.encounters.findIndex(e => e.id === encounter.id));
  const prev = $derived(raid.encounters[i - 1]);
  const next = $derived(raid.encounters[i + 1]);
</script>

{#if raid.encounters.length > 1}
  {#if compact}
    <nav class="stepper" aria-label="Encounter {i + 1} of {raid.encounters.length}">
      {#if prev}<a href={encounterPath(raid, prev)} title="Previous: {prev.name}" aria-label="Previous encounter: {prev.name}">‹</a>{:else}<span class="off" aria-hidden="true">‹</span>{/if}
      <span class="count">{i + 1} / {raid.encounters.length}</span>
      {#if next}<a href={encounterPath(raid, next)} title="Next: {next.name}" aria-label="Next encounter: {next.name}">›</a>{:else}<span class="off" aria-hidden="true">›</span>{/if}
    </nav>
  {:else}
    <nav class="pager" aria-label="Other encounters in {raid.name}">
      {#if prev}
        <a class="prev" href={encounterPath(raid, prev)}><small>← Previous · {pad(i)}</small><span>{prev.name}</span></a>
      {:else}<span></span>{/if}
      {#if next}
        <a class="next" href={encounterPath(raid, next)}><small>Next · {pad(i + 2)} →</small><span>{next.name}</span></a>
      {/if}
    </nav>
  {/if}
{/if}

<style>
  /* Button group: joined 32px buttons. */
  .stepper {
    display: inline-flex;
    align-items: stretch;
    height: var(--control-md);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--control-bg);
    font-size: .8125rem;
    overflow: hidden;
  }
  .stepper a,
  .stepper .off {
    display: grid;
    place-items: center;
    width: 30px;
    font-size: 1rem;
    line-height: 1;
  }
  .stepper a {
    color: var(--fg);
  }
  .stepper a:hover {
    background: var(--control-bg-hover);
    color: var(--fg);
  }
  .stepper .off {
    color: var(--fg-subtle);
  }
  .count {
    display: grid;
    place-items: center;
    padding: 0 8px;
    color: var(--fg-muted);
    font-variant-numeric: tabular-nums;
    border-inline: 1px solid var(--border);
  }
  .pager {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    margin-top: 40px;
  }
  .pager a {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 12px 16px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    transition: border-color .12s;
  }
  .pager a:hover {
    border-color: var(--fg-subtle);
    color: inherit;
  }
  .pager a span {
    font-size: 1rem;
    font-weight: 600;
    color: var(--accent-fg);
  }
  .pager small {
    font-size: .75rem;
    color: var(--fg-muted);
  }
  .pager .next {
    grid-column: 2;
    text-align: right;
  }
  @media (max-width: 899px) {
    .pager {
      grid-template-columns: 1fr;
    }
    .pager .next {
      grid-column: 1;
    }
  }
</style>
