<script lang="ts">
  import type { HpWindow } from '../../types';
  import { describeHp, formatHp } from '../../lib/hp';

  // A boss HP bar drawn like the in-game one: remaining HP fills from the left.
  // Highlighted segments mark when the mechanic happens; a tick marks a single trigger point.
  let { windows, approx = false }: { windows: HpWindow[]; approx?: boolean } = $props();
  const fill = $derived(Math.max(...windows.map(w => w.from)));
</script>

<div class="hp" role="img" aria-label={describeHp(windows, approx)}>
  <div class="hp-track" class:approx>
    <span class="hp-fill" style:width="{fill}%"></span>
    {#each windows as w}
      {#if w.to === undefined}
        <span class="hp-tick" style:left="{w.from}%"></span>
      {:else}
        <span class="hp-window" style:left="{w.to}%" style:width="{w.from - w.to}%"></span>
      {/if}
    {/each}
  </div>
  <span class="hp-label" aria-hidden="true">{formatHp(windows, approx)}</span>
</div>
