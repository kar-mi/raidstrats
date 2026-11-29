<svelte:options namespace="svg"/>

<script lang="ts">
  import type { RingEffect } from '../../../types';
  import type { Moment } from '../../../lib/animation/Timeline';
  import { palette } from '../../../lib/animation/palette';

  let { effect, moment }: { effect: RingEffect; moment: Moment } = $props();
  const ring = $derived(moment.ring(effect.r, effect.durMs, effect.delayMs));
</script>

{#if ring.alpha > 0}
  <circle cx={effect.at.x} cy={effect.at.y} r={ring.radius} fill="none" stroke={palette.danger} stroke-width="4" stroke-opacity={0.75 * ring.alpha}/>
  <circle cx={effect.at.x} cy={effect.at.y} r={ring.radius} fill="none" stroke={palette.dangerPale} stroke-width="1" stroke-opacity={ring.alpha}/>
{/if}
