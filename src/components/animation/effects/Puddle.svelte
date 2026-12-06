<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Point, PuddleEffect } from '../../../types';
  import { palette } from '../../../lib/animation/palette';

  let { at, r = 12, tone, alpha, flash = 0 }: { at: Point; r?: number; tone?: PuddleEffect['tone']; alpha: number; flash?: number } = $props();
  const area = $derived(tone === 'white' || tone === 'dark' ? palette.orbs[tone] : undefined);
  const fill = $derived(area ? area.fill : tone === 'bait' || tone === 'yellow' ? palette.bait : tone === 'safe' ? palette.crystal.fill : palette.danger);
  const stroke = $derived(area ? area.stroke : tone === 'bait' || tone === 'yellow' ? palette.bait : tone === 'safe' ? palette.crystal.stroke : palette.dangerLight);
</script>

<circle cx={at.x} cy={at.y} {r} {fill} fill-opacity={(tone === 'dark' ? 0.75 : 0.35) * alpha} {stroke} stroke-opacity={alpha} stroke-width=".8"/>
{#if tone === 'yellow' && flash > 0}<circle cx={at.x} cy={at.y} {r} fill={palette.flash} fill-opacity={0.8 * flash}/>{/if}
