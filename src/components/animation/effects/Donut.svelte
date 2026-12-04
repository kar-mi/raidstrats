<svelte:options namespace="svg"/>

<script lang="ts">
  import type { DonutEffect } from '../../../types';
  import { donutPath } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, clip }: { effect: DonutEffect; clip: string } = $props();
  const d = $derived(donutPath(effect.inner, effect.outer, effect.at));
</script>

<!-- A seal stays down across steps, so it is drawn at a constant opacity rather than fading in each step. -->
<path {d} clip-path={effect.at ? `url(#${clip})` : undefined} fill-rule="evenodd" fill={effect.tone === 'purple' ? palette.lightning.fill : palette.danger} fill-opacity=".45" stroke={effect.tone === 'purple' ? palette.lightning.glow : palette.dangerLight} stroke-opacity=".8" stroke-width=".8"/>
