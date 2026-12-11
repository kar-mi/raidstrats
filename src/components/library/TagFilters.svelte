<script lang="ts">
  import type { TagGroup } from '../../types';
  import { hasFilters, type Filters } from '../../lib/tags';

  let { groups, filters, ontoggle, onclear }: { groups: TagGroup[]; filters: Filters; ontoggle: (groupId: string, tagId: string) => void; onclear: () => void } = $props();
</script>

<div class="tag-filters">
  {#each groups as group (group.id)}
    <div class="tag-row" role="group" aria-label="Filter by {group.name.toLowerCase()}">
      <span class="field-label">{group.name}</span>
      {#each group.tags as tag (tag.id)}
        <button class="tag-chip" aria-pressed={filters[group.id] === tag.id} onclick={() => ontoggle(group.id, tag.id)}>{tag.name}</button>
      {/each}
    </div>
  {/each}
  {#if hasFilters(filters)}<button class="clear-filters" onclick={onclear}>Clear filters</button>{/if}
</div>

<style>
  .tag-filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 32px;
    padding: 4px 0 12px;
    border-bottom: 1px solid var(--border-muted);
  }
  .tag-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .tag-row > .field-label {
    min-width: 80px;
  }
  /* Small toggle buttons. */
  .tag-chip {
    height: var(--control-sm);
    padding: 0 10px;
    background: var(--control-bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    font-size: .8125rem;
    font-weight: 500;
    color: var(--fg);
  }
  .tag-chip:hover {
    background: var(--control-bg-hover);
  }
  .tag-chip[aria-pressed=true],
  .tag-chip[aria-pressed=true]:hover {
    background: var(--accent-muted);
    border-color: var(--accent-emphasis);
    color: var(--accent-fg);
  }
  /* Invisible button. */
  .clear-filters {
    margin-left: auto;
    height: var(--control-sm);
    padding: 0 8px;
    background: none;
    border-radius: var(--radius);
    font-size: .8125rem;
    font-weight: 500;
    color: var(--accent-fg);
  }
  .clear-filters:hover {
    background: var(--neutral-muted);
  }
  @media (max-width: 899px) {
    .tag-filters {
      flex-direction: column;
      align-items: stretch;
    }
    .clear-filters {
      margin-left: 0;
      align-self: flex-start;
    }
    .tag-row > .field-label {
      width: 100%;
      min-width: 0;
    }
  }
</style>
