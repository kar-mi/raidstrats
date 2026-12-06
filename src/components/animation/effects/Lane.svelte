<svelte:options namespace="svg"/>

<script lang="ts">
  import type { LaneEffect, Point } from '../../../types';
  import { bandPoints, lineEnd } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, from, to, clip }: { effect: LaneEffect; from: Point; to: Point; clip: string } = $props();
</script>

<polygon clip-path="url(#{clip})" points={bandPoints(from, lineEnd(from, to, effect.extend), effect.width ?? 10)} fill={palette.danger} fill-opacity=".32" stroke={palette.dangerLight} stroke-opacity=".6" stroke-width=".6"/>
