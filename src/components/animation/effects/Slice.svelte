<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Point, SliceEffect } from '../../../types';
  import type { Moment } from '../../../lib/animation/FrameTimeline';
  import { sectorPath } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, from, moment, clip }: { effect: SliceEffect; from: Point; moment: Moment; clip: string } = $props();
  const s = $derived(moment.slice(effect.fromDeg, effect.toDeg));
  const half = $derived((effect.angle ?? 30) / 2);
</script>

<path d={sectorPath(from, s.deg - half, s.deg + half, 200)} clip-path="url(#{clip})" fill={palette.slice} fill-opacity={0.45 * s.alpha} stroke={palette.slice} stroke-opacity={s.alpha} stroke-width=".8"/>
