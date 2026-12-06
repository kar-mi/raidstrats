<svelte:options namespace="svg"/>

<script lang="ts">
  import type { PlayerColor, Point } from '../../../types';
  import { palette } from '../../../lib/animation/palette';

  let { at, color, alpha }: { at: Point; color: PlayerColor; alpha: number } = $props();
  const orb = $derived(palette.orbs[color]);
</script>

<g transform="translate({at.x} {at.y})" opacity={alpha}>
  <line x1="12" y1="-6" x2="34" y2="-40" stroke={palette.boss.stroke} stroke-width="2" stroke-linecap="round"/>
  <circle cx="36" cy="-43" r="9" fill={orb.fill} fill-opacity=".25"/>
  <path d="M36-52 41-43 36-34 31-43Z" fill={orb.fill} stroke={orb.stroke} stroke-width="1.2" stroke-linejoin="round"/>
</g>
