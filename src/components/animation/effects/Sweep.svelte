<svelte:options namespace="svg"/>

<script lang="ts">
  import type { SweepEffect } from '../../../types';
  import type { Moment } from '../../../lib/animation/FrameTimeline';
  import { sweepSegments } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, moment, clip, reach }: { effect: SweepEffect; moment: Moment; clip: string; reach?: number } = $props();
  const sweep = $derived(moment.sweep(effect.durMs));
  const segments = $derived(sweepSegments(effect.from, effect.to, sweep.progress, effect.gaps, effect.gapWidth, reach));
</script>

{#if sweep.alpha > 0}
  <g clip-path="url(#{clip})" stroke-linecap="butt">
    {#each segments as [a, b]}
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={palette.lightning.glow} stroke-width="6" stroke-opacity={0.6 * sweep.alpha}/>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={palette.lightning.bolt} stroke-width="2" stroke-opacity={sweep.alpha}/>
    {/each}
  </g>
{/if}
