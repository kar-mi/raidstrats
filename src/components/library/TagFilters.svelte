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
