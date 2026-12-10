<svelte:options namespace="svg"/>

<script lang="ts">
  import type { BeamEffect, Point } from '../../../types';
  import type { Moment } from '../../../lib/animation/FrameTimeline';
  import { bearing, sectorPath } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, from, moment, clip }: { effect: BeamEffect; from: Point; moment: Moment; clip: string } = $props();
  // Long enough to cross the whole arena from just off its edge; the arena clip trims it.
  const LEN = 320;
  const s = $derived(moment.beam(effect.durMs));
  const deg = $derived(effect.fromDeg + (effect.toDeg - effect.fromDeg) * s.progress);
  const tip = $derived(bearing(from, deg, LEN));
</script>

{#if s.alpha > 0}
  <g clip-path="url(#{clip})" stroke-linecap="round">
    {#if deg !== effect.fromDeg}<path d={sectorPath(from, effect.fromDeg, deg, LEN)} fill={palette.lightning.fill} fill-opacity={0.22 * s.alpha}/>{/if}
    <line x1={from.x} y1={from.y} x2={tip.x} y2={tip.y} stroke={palette.lightning.glow} stroke-width="7" stroke-opacity={0.6 * s.alpha}/>
    <line x1={from.x} y1={from.y} x2={tip.x} y2={tip.y} stroke={palette.lightning.bolt} stroke-width="2.2" stroke-opacity={s.alpha}/>
  </g>
{/if}
