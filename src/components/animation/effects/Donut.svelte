<svelte:options namespace="svg"/>

<script lang="ts">
  import type { DonutEffect } from '../../../types';
  import { donutPath } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect }: { effect: DonutEffect } = $props();
  const d = $derived(donutPath(effect.inner, effect.outer));
</script>

<!-- A seal stays down across steps, so it is drawn at a constant opacity rather than fading in each step. -->
<path {d} fill-rule="evenodd" fill={palette.danger} fill-opacity=".45" stroke={palette.dangerLight} stroke-opacity=".8" stroke-width=".8"/>
