<svelte:options namespace="svg"/>

<script lang="ts">
  import type { LineEffect, Point } from '../../../types';
  import type { LineState } from '../../../lib/animation/FrameTimeline';
  import { lerp, lineEnd } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, from, to, state }: { effect: LineEffect; from: Point; to: Point; state: LineState } = $props();
  const end = $derived(lineEnd(from, to, effect.extend));
  const tip = $derived(lerp(from, end, state.progress));
</script>

<line x1={from.x} y1={from.y} x2={end.x} y2={end.y} stroke={palette.danger} stroke-width="10" stroke-opacity={state.glow}/>
<line x1={from.x} y1={from.y} x2={tip.x} y2={tip.y} stroke={palette.danger} stroke-width="10" stroke-opacity={state.casting}/>
{#if state.flash > 0}
  <line x1={from.x} y1={from.y} x2={end.x} y2={end.y} stroke={effect.result === 'miss' ? palette.dangerPale : palette.impact} stroke-width="10" stroke-opacity={state.flash}/>
{/if}
