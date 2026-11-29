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
  {#if effect.tone === 'miss'}
    <rect x={p.x - s / 2 + 1} y={p.y - s / 2 + 1} width={s - 2} height={s - 2} fill={palette.miss} fill-opacity=".55"/>
  {:else if effect.tone === 'safe'}
    <rect x={p.x - s / 2 + 1} y={p.y - s / 2 + 1} width={s - 2} height={s - 2} fill={palette.safe} fill-opacity={0.75 * alpha} stroke={palette.safeLight} stroke-opacity={alpha} stroke-width="1"/>
  {:else}
    <circle cx={p.x} cy={p.y} r={s * 0.42} fill={palette.bait} fill-opacity={0.28 * alpha} stroke={palette.bait} stroke-opacity={0.9 * alpha} stroke-width=".9"/>
  {/if}
{/each}
