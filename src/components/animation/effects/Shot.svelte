<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Point } from '../../../types';
  import { palette } from '../../../lib/animation/palette';

  let { from, to, alpha }: { from: Point; to: Point; alpha: number } = $props();
</script>

<line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={palette.tornado} stroke-width="1.4" stroke-linecap="round" stroke-opacity={alpha}/>
