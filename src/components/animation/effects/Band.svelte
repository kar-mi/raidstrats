<svelte:options namespace="svg"/>

<script lang="ts">
  import type { BandEffect } from '../../../types';
  import { bandPoints } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, alpha, clip }: { effect: BandEffect; alpha: number; clip: string } = $props();
  const fill = $derived(effect.tone === 'red' ? palette.danger : effect.tone === 'purple' ? palette.lightning.fill : palette.bait);
  const stroke = $derived(effect.tone === 'red' ? palette.dangerLight : effect.tone === 'purple' ? palette.lightning.glow : palette.bait);
</script>

<polygon clip-path="url(#{clip})" points={bandPoints(effect.from, effect.to, effect.width)} {fill} fill-opacity={0.32 * alpha} {stroke} stroke-opacity={0.6 * alpha} stroke-width=".6"/>
