<svelte:options namespace="svg"/>

<script lang="ts">
  import type { Point } from '../../../types';
  import { palette } from '../../../lib/animation/palette';

  let { at }: { at: Point } = $props();
</script>

<circle cx={at.x} cy={at.y} r="7.5" fill={palette.safe} fill-opacity=".85" stroke={palette.safeLight} stroke-width=".8"/>
