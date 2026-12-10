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
    gap: 12px 40px;
    padding: 16px 0;
    border-bottom: 1px solid var(--line);
  }
  .tag-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .tag-row > .field-label {
    min-width: 88px;
    font-size: .8125rem;
  }
  .tag-chip {
    background: #111820;
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 6px 14px;
    font-size: .8125rem;
    color: #aebfca;
    transition: border-color .2s,background .2s;
  }
  .tag-chip:hover {
    border-color: #547b72;
    color: #d4e3e7;
  }
  .tag-chip[aria-pressed=true] {
    background: #1b302c;
    border-color: var(--accent);
    color: #a3e3d0;
  }
  .clear-filters {
    margin-left: auto;
    background: none;
    padding: 0;
    font-size: .8125rem;
    color: var(--accent);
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
