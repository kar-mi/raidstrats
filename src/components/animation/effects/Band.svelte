<svelte:options namespace="svg"/>

<script lang="ts">
  import type { BandEffect } from '../../../types';
  import { bandPoints } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, alpha }: { effect: BandEffect; alpha: number } = $props();
</script>

<polygon points={bandPoints(effect.from, effect.to, effect.width)} fill={palette.bait} fill-opacity={0.32 * alpha} stroke={palette.bait} stroke-opacity={0.6 * alpha} stroke-width=".6"/>
