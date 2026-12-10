<svelte:options namespace="svg"/>

<script lang="ts">
  import type { TornadoEffect } from '../../../types';
  import type { Moment } from '../../../lib/animation/FrameTimeline';
  import { lerp } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, moment }: { effect: TornadoEffect; moment: Moment } = $props();
  const travel = $derived(moment.travel(effect.durMs));
  const at = $derived(lerp(effect.from, effect.to, travel.progress));
</script>

{#if travel.telegraph > 0}
  <!-- The yellow path shows first, so the viewer sees where the tornado will go. -->
  <line x1={effect.from.x} y1={effect.from.y} x2={effect.to.x} y2={effect.to.y} stroke={palette.bait} stroke-width="16" stroke-linecap="butt" stroke-opacity={0.4 * travel.telegraph}/>
{/if}
{#if travel.alpha > 0}
  <g transform="translate({at.x} {at.y})" opacity={travel.alpha}>
    <g class="spin">
      <circle r="9" fill={palette.tornado} fill-opacity=".3" stroke={palette.tornado} stroke-width=".9"/>
      <path d="M-6.8 0A6.8 6.8 0 0 1 3 -6M6.8 0A6.8 6.8 0 0 1 -3 6M-2.4 0A2.4 2.4 0 0 1 2.4 0" fill="none" stroke={palette.tornado} stroke-width="1.2" stroke-linecap="round"/>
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
