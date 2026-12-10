<svelte:options namespace="svg"/>

<script lang="ts">
  import type { LineEffect, Point } from '../../../types';
  import type { LineState } from '../../../lib/animation/FrameTimeline';
  import { lerp, lineEnd } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, from, to, intercept, state }: { effect: LineEffect; from: Point; to: Point; intercept?: Point; state: LineState } = $props();
  const end = $derived(lineEnd(from, to, effect.extend));
  const tip = $derived(lerp(from, intercept ?? end, state.progress));
  const angle = $derived(Math.atan2(end.y - from.y, end.x - from.x) * 180 / Math.PI);
  const color = $derived(effect.tone === 'green' ? palette.crystal.fill : palette.danger);
  const outline = $derived(effect.tone === 'green' ? palette.crystal.stroke : palette.dangerPale);
</script>

{#if effect.projectile}
  <line x1={from.x} y1={from.y} x2={end.x} y2={end.y} stroke={color} stroke-width="1" stroke-opacity=".35"/>
  <ellipse cx={tip.x} cy={tip.y} rx="1.6" ry=".8" transform="rotate({angle} {tip.x} {tip.y})" fill={color} stroke={outline} stroke-width=".5" opacity={Math.max(.3, Math.min(1, state.casting * 2 + state.flash))}/>
{:else}
<line x1={from.x} y1={from.y} x2={end.x} y2={end.y} stroke={palette.danger} stroke-width="10" stroke-opacity={state.glow}/>
<line x1={from.x} y1={from.y} x2={tip.x} y2={tip.y} stroke={palette.danger} stroke-width="10" stroke-opacity={state.casting}/>
{#if state.flash > 0}
  <line x1={from.x} y1={from.y} x2={end.x} y2={end.y} stroke={effect.result === 'miss' ? palette.dangerPale : palette.impact} stroke-width="10" stroke-opacity={state.flash}/>
{/if}
{/if}
