<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Point } from '../../../types';
  import { palette } from '../../../lib/animation/palette';

  let { at, r = 12, alpha }: { at: Point; r?: number; alpha: number } = $props();
</script>

<circle cx={at.x} cy={at.y} {r} fill={palette.danger} fill-opacity={0.35 * alpha} stroke={palette.dangerLight} stroke-opacity={alpha} stroke-width=".8"/>
