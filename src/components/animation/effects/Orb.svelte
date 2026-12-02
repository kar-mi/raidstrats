<svelte:options namespace="svg"/>

<script lang="ts">
  import type { PlayerColor, Point } from '../../../types';
  import { palette } from '../../../lib/animation/palette';

  let { at, color = 'blue', eye = false, order }: { at: Point; color?: PlayerColor; eye?: boolean; order?: number } = $props();
  const fill = $derived(color === 'red' ? palette.danger : palette.safe);
  const stroke = $derived(color === 'red' ? palette.dangerLight : palette.safeLight);
</script>

<circle cx={at.x} cy={at.y} r="7.5" {fill} fill-opacity=".85" {stroke} stroke-width=".8"/>
{#if eye}
  <path d="M-5 0Q0-5 5 0Q0 5-5 0Z" transform="translate({at.x} {at.y})" fill="#fff"/>
  <circle cx={at.x} cy={at.y} r="2" fill={palette.danger}/>
{/if}
{#if order !== undefined}
  <text x={at.x} y={at.y - 10} text-anchor="middle" font-size="7" font-weight="700" font-family="system-ui, sans-serif" fill={palette.arrow}>{order}</text>
{/if}
