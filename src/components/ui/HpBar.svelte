<script lang="ts">
  import type { HpWindow } from '../../types';
  import { describeHp, formatHp } from '../../lib/format';

  // A boss HP bar drawn like the in-game one: remaining HP fills from the left.
  // Highlighted segments mark when the mechanic happens; a tick marks a single trigger point.
  let { windows, approx = false, inline = false }: { windows: HpWindow[]; approx?: boolean; inline?: boolean } = $props();
  const fill = $derived(Math.max(...windows.map(w => w.from)));
</script>

<div class="hp" class:inline role="img" aria-label={describeHp(windows, approx)}>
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

<style>
  .hp {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .inline {
    flex-direction: row;
    align-items: center;
    gap: 12px;
  }
  .inline .hp-track {
    width: 150px;
  }
  .hp-track {
    position: relative;
    height: 8px;
    border-radius: var(--radius);
    background: var(--control-bg);
    overflow: hidden;
  }
  .hp-fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: color-mix(in srgb, var(--danger-fg) 25%, var(--control-bg));
  }
  .hp-window {
    position: absolute;
    top: 0;
    bottom: 0;
    background: #e0605c;
  }
  .hp-tick {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 3px;
    margin-left: -2px;
    background: #ffd3c8;
  }
  .hp-label {
    font-size: .75rem;
    color: var(--danger-fg);
    font-variant-numeric: tabular-nums;
  }
</style>
