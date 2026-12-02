<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Point, PuddleEffect } from '../../../types';
  import { palette } from '../../../lib/animation/palette';

  let { at, r = 12, tone, alpha }: { at: Point; r?: number; tone?: PuddleEffect['tone']; alpha: number } = $props();
  const fill = $derived(tone === 'bait' ? palette.bait : tone === 'safe' ? palette.crystal.fill : palette.danger);
  const stroke = $derived(tone === 'bait' ? palette.bait : tone === 'safe' ? palette.crystal.stroke : palette.dangerLight);
</script>

<circle cx={at.x} cy={at.y} {r} {fill} fill-opacity={0.35 * alpha} {stroke} stroke-opacity={alpha} stroke-width=".8"/>
