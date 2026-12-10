<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Grid } from '../../lib/animation/Grid';
  import { palette } from '../../lib/animation/palette';

  let { grid, lines = true, border, uid, view = 120, radius = 100, floor }: { grid?: Grid; lines?: boolean; border?: 'purple'; uid: string; view?: number; radius?: number; floor?: Snippet } = $props();
  const H = Grid.HALF;
  const W = $derived(grid?.wall ?? H);
</script>

<defs>
  <pattern id="grid-{uid}" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0v16" fill="none" stroke={palette.gridLine} stroke-width=".3"/></pattern>
  <clipPath id="arena-{uid}">{#if grid}<rect x={-W} y={-W} width={W * 2} height={W * 2}/>{:else}<circle r={radius}/>{/if}</clipPath>
  <marker id="head-{uid}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 8 4 0 8Z" fill={palette.arrow}/></marker>
</defs>
<rect x={-view} y={-view} width={view * 2} height={view * 2} fill={palette.background}/>
<rect x={-view} y={-view} width={view * 2} height={view * 2} fill="url(#grid-{uid})"/>

{#if grid}
  <rect x={-W} y={-W} width={W * 2} height={W * 2} fill={palette.floor}/>
  {@render floor?.()}
  <g fill="none" stroke={palette.arenaLine} stroke-width=".5">
    {#if lines}
    {#each grid.innerLines() as v}<path d="M{v} {-H}V{H}M{-H} {v}H{H}"/>{/each}
    <rect x={-H} y={-H} width={H * 2} height={H * 2} stroke-width=".9"/>
    {/if}
    <rect x={-W} y={-W} width={W * 2} height={W * 2} stroke={border === 'purple' ? palette.lightning.fill : palette.gridBorder} stroke-width={border === 'purple' ? .8 : 1.2}/>
  </g>
  <g class="compass" fill={palette.compass} aria-hidden="true"><text y={-W - 6}>N</text><text x={W + 8} y="3">E</text><text y={W + 12}>S</text><text x={-W - 8} y="3">W</text></g>
{:else}
  <g fill="none" stroke={palette.arenaLine} stroke-width=".8"><circle r={radius} fill={palette.floor}/><path d="M0 {-radius}V{radius}M{-radius} 0H{radius}" stroke={palette.arenaCross}/></g>
  {@render floor?.()}
  <g class="compass" fill={palette.compass} aria-hidden="true"><text y="-105">N</text><text x="108" y="3">E</text><text y="112">S</text><text x="-108" y="3">W</text></g>
{/if}

<style>
  .compass {
    font-family: system-ui, sans-serif;
    font-size: 8px;
    text-anchor: middle;
  }
</style>
