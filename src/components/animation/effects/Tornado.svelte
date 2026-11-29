<svelte:options namespace="svg"/>

<script lang="ts">
  import type { TornadoEffect } from '../../../types';
  import type { Moment } from '../../../lib/animation/Timeline';
  import { lerp } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, moment }: { effect: TornadoEffect; moment: Moment } = $props();
  const travel = $derived(moment.travel(effect.durMs));
  const at = $derived(lerp(effect.from, effect.to, travel.progress));
</script>

{#if travel.alpha > 0}
  <line x1={effect.from.x} y1={effect.from.y} x2={at.x} y2={at.y} stroke={palette.tornado} stroke-width="5" stroke-linecap="round" stroke-opacity={0.18 * travel.alpha}/>
  <g transform="translate({at.x} {at.y})" opacity={travel.alpha}>
    <g class="spin">
      <circle r="6" fill={palette.tornado} fill-opacity=".3" stroke={palette.tornado} stroke-width=".7"/>
      <path d="M-4.5 0A4.5 4.5 0 0 1 2 -4M4.5 0A4.5 4.5 0 0 1 -2 4M-1.6 0A1.6 1.6 0 0 1 1.6 0" fill="none" stroke={palette.tornado} stroke-width=".9" stroke-linecap="round"/>
    </g>
  </g>
{/if}

<style>
  .spin {
    animation: spin 700ms linear infinite;
  }
  @keyframes spin {
    to { transform: rotate(-360deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .spin {
      animation: none;
    }
  }
</style>
