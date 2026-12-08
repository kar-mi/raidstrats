<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Point, PuddleEffect } from '../../../types';
  import { palette } from '../../../lib/animation/palette';

  let { at, r = 12, tone, alpha, flash = 0 }: { at: Point; r?: number; tone?: PuddleEffect['tone']; alpha: number; flash?: number } = $props();
  const area = $derived(tone === 'white' || tone === 'dark' ? palette.orbs[tone] : undefined);
  const fill = $derived(area ? area.fill : tone === 'bait' || tone === 'yellow' ? palette.bait : tone === 'safe' ? palette.crystal.fill : palette.danger);
  const stroke = $derived(area ? area.stroke : tone === 'bait' || tone === 'yellow' ? palette.bait : tone === 'safe' ? palette.crystal.stroke : palette.dangerLight);
  const fillOpacity = $derived(tone === 'dark' ? 0.75 : tone === 'aura' ? 0.12 : 0.35);
</script>

<circle cx={at.x} cy={at.y} {r} {fill} fill-opacity={fillOpacity * alpha} {stroke} stroke-opacity={alpha} stroke-width={tone === 'aura' ? 1.8 : 0.8} stroke-dasharray={tone === 'aura' ? '3 2' : undefined}/>
{#if tone === 'yellow' && flash > 0}<circle cx={at.x} cy={at.y} {r} fill={palette.flash} fill-opacity={0.8 * flash}/>{/if}
