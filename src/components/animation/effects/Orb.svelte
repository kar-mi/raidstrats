<svelte:options namespace="svg"/>

<script lang="ts">
  import type { PlayerColor, Point } from '../../../types';
  import { palette } from '../../../lib/animation/palette';

  let { at, color = 'blue' }: { at: Point; color?: PlayerColor } = $props();
  const fill = $derived(color === 'red' ? palette.danger : palette.safe);
  const stroke = $derived(color === 'red' ? palette.dangerLight : palette.safeLight);
</script>

<circle cx={at.x} cy={at.y} r="7.5" {fill} fill-opacity=".85" {stroke} stroke-width=".8"/>
