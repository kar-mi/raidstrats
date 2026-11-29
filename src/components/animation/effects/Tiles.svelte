<svelte:options namespace="svg"/>

<script lang="ts">
  import type { TilesEffect } from '../../../types';
  import type { Grid } from '../../../lib/animation/Grid';
  import { palette } from '../../../lib/animation/palette';

  let { effect, grid, alpha }: { effect: TilesEffect; grid: Grid; alpha: number } = $props();
  const s = $derived(grid.cellSize);
  const centers = $derived(effect.cells.map(c => grid.cellCenter(c)).filter(p => p !== null));
</script>

{#each centers as p}
  {#if effect.tone === 'bait'}
    <circle cx={p.x} cy={p.y} r={s * 0.42} fill={palette.bait} fill-opacity={0.28 * alpha} stroke={palette.bait} stroke-opacity={0.9 * alpha} stroke-width=".9"/>
  {:else}
    {@const safe = effect.tone === 'safe'}
    <rect x={p.x - s / 2 + 1} y={p.y - s / 2 + 1} width={s - 2} height={s - 2}
      fill={safe ? palette.safe : palette.miss} fill-opacity={safe ? 0.75 * alpha : 0.55}
      stroke={safe ? palette.safeLight : undefined} stroke-opacity={alpha} stroke-width="1"/>
  {/if}
{/each}
