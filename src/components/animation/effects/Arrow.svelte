<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Point } from '../../../types';
  import { palette } from '../../../lib/animation/palette';

  let { from, to, alpha, marker }: { from: Point; to: Point; alpha: number; marker: string } = $props();
</script>

<line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={palette.arrow} stroke-width="1.2" stroke-dasharray="3 3" marker-end="url(#{marker})" opacity={alpha * 0.9}/>
