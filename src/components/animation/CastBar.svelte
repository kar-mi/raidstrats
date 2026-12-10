<svelte:options namespace="svg"/>

<script lang="ts">
  import type { AnimCast, Point } from '../../types';
  import { palette } from '../../lib/animation/palette';

  let { cast, left, at }: { cast: AnimCast; left: number; at: Point } = $props();
  const WIDTH = 34;
  const BOX = 60;
</script>

<!-- Below the actor, or above it (over any marker) with `above`. -->
<g transform="translate({at.x} {at.y + (cast.above ? -34 : 18)})">
  <rect x={-BOX / 2} y="-2.5" width={BOX} height="14" rx="1.5" fill={palette.boss.fill} fill-opacity=".75" stroke={palette.boss.stroke} stroke-width=".6"/>
  <rect x={-WIDTH / 2} width={WIDTH} height="3" rx="1.5" fill={palette.outline}/>
  <rect x={-WIDTH / 2} width={(WIDTH * left) / cast.totalS} height="3" rx="1.5" fill={palette.danger}/>
  <text y="8.5" font-size="4.5" text-anchor="middle" font-family="system-ui, sans-serif" fill={palette.arrow}>{cast.label}: {cast.unit === 'hits' ? `${Math.round(left)}/${cast.totalS}` : `${left.toFixed(1)}s`}</text>
</g>
