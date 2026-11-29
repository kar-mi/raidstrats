<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Grid } from '../../lib/animation/Grid';
  import { palette } from '../../lib/animation/palette';

  let { grid, uid, floor }: { grid?: Grid; uid: string; floor?: Snippet } = $props();
  const H = Grid.HALF;
</script>

<defs>
  <pattern id="grid-{uid}" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0v16" fill="none" stroke={palette.gridLine} stroke-width=".3"/></pattern>
  <clipPath id="arena-{uid}">{#if grid}<rect x={-H} y={-H} width={H * 2} height={H * 2}/>{:else}<circle r="100"/>{/if}</clipPath>
  <marker id="head-{uid}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 8 4 0 8Z" fill={palette.arrow}/></marker>
</defs>
<rect x="-120" y="-120" width="240" height="240" fill={palette.background}/>
<rect x="-120" y="-120" width="240" height="240" fill="url(#grid-{uid})"/>

{#if grid}
  <rect x={-H} y={-H} width={H * 2} height={H * 2} fill={palette.floor}/>
  {@render floor?.()}
  <g fill="none" stroke={palette.arenaLine} stroke-width=".5">
    {#each grid.innerLines() as v}<path d="M{v} {-H}V{H}M{-H} {v}H{H}"/>{/each}
    <rect x={-H} y={-H} width={H * 2} height={H * 2} stroke={palette.gridBorder} stroke-width="1.2"/>
  </g>
  <g class="compass" fill={palette.compass} aria-hidden="true"><text y="-111">N</text><text x="113" y="3">E</text><text y="118">S</text><text x="-113" y="3">W</text></g>
{:else}
  <g fill="none" stroke={palette.arenaLine} stroke-width=".8"><circle r="100" fill={palette.floor}/><path d="M0-100V100M-100 0H100" stroke={palette.arenaCross}/></g>
  <g class="compass" fill={palette.compass} aria-hidden="true"><text y="-105">N</text><text x="108" y="3">E</text><text y="112">S</text><text x="-108" y="3">W</text></g>
{/if}

<style>
  .compass {
    font-family: system-ui, sans-serif;
    font-size: 8px;
    text-anchor: middle;
  }
</style>
