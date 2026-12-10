<svelte:options namespace="svg"/>

<script lang="ts">
  import type { RingEffect } from '../../../types';
  import type { Moment } from '../../../lib/animation/FrameTimeline';
  import { palette } from '../../../lib/animation/palette';

  let { effect, moment }: { effect: RingEffect; moment: Moment } = $props();
  const ring = $derived(moment.ring(effect.r, effect.durMs, effect.delayMs));
  const outer = $derived(effect.tone === 'purple' ? palette.lightning.fill : effect.tone === 'yellow' ? palette.bait : palette.danger);
  const inner = $derived(effect.tone === 'purple' ? palette.lightning.bolt : effect.tone === 'yellow' ? palette.baitPale : palette.dangerPale);
</script>

{#if ring.alpha > 0}
  <circle cx={effect.at.x} cy={effect.at.y} r={ring.radius} fill="none" stroke={outer} stroke-width="4" stroke-opacity={0.75 * ring.alpha}/>
  <circle cx={effect.at.x} cy={effect.at.y} r={ring.radius} fill="none" stroke={inner} stroke-width="1" stroke-opacity={ring.alpha}/>
{/if}
