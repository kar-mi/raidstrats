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
  .stepper {
    display: inline-flex;
    align-items: center;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    font-size: .8125rem;
  }
  .stepper a,
  .stepper .off {
    display: grid;
    place-items: center;
    width: 32px;
    height: 30px;
    font-size: 1.1rem;
    line-height: 1;
  }
  .stepper a {
    color: #c8d7df;
  }
  .stepper a:hover {
    background: #1b302c;
    color: var(--accent);
  }
  .stepper .off {
    color: #3a4a56;
  }
  .count {
    padding: 0 8px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
    border-inline: 1px solid var(--line);
    line-height: 30px;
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
    gap: 6px;
    padding: 18px 20px;
    border: 1px solid var(--line);
    border-radius: 7px;
    background: var(--panel);
    transition: border-color .2s;
  }
  .pager a:hover {
    border-color: #547b72;
  }
  .pager a span {
    font-size: 1.05rem;
    font-weight: 580;
    color: #e9eef2;
  }
  .pager small {
    font-size: .75rem;
    color: var(--muted);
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
