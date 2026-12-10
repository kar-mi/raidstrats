<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Point } from '../../../types';
  import type { Moment } from '../../../lib/animation/FrameTimeline';
  import { palette } from '../../../lib/animation/palette';

  let { at, moment }: { at: Point; moment: Moment } = $props();
  const burst = $derived(moment.burst);
</script>

<circle cx={at.x} cy={at.y} r={9 + 9 * burst.progress} fill={palette.crystal.fill} fill-opacity={burst.alpha * 0.75} stroke={palette.crystal.stroke} stroke-opacity={burst.alpha} stroke-width="1.6"/>
