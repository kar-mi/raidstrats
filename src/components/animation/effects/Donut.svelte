<svelte:options namespace="svg"/>

<script lang="ts">
  import type { DonutEffect } from '../../../types';
  import { donutPath } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, clip, flash }: { effect: DonutEffect; clip: string; flash: number } = $props();
  const yellow = $derived(effect.tone === 'yellow');
  const fill = $derived(effect.tone === 'purple' ? palette.lightning.fill : yellow ? palette.bait : palette.danger);
  const stroke = $derived(effect.tone === 'purple' ? palette.lightning.glow : yellow ? palette.bait : palette.dangerLight);
  const d = $derived(donutPath(effect.inner, effect.outer, effect.at));
</script>

<!-- A seal stays down across steps, so it is drawn at a constant opacity rather than fading in each step. -->
<path {d} clip-path={effect.at ? `url(#${clip})` : undefined} fill-rule="evenodd" {fill} fill-opacity=".45" {stroke} stroke-opacity=".8" stroke-width=".8"/>
{#if yellow && flash > 0}<path {d} clip-path={effect.at ? `url(#${clip})` : undefined} fill-rule="evenodd" fill={palette.flash} fill-opacity={0.8 * flash}/>{/if}
