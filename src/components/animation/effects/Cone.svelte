<svelte:options namespace="svg"/>

<script lang="ts">
  import type { ConeEffect, Point } from '../../../types';
  import type { LineState } from '../../../lib/animation/Timeline';
  import { conePath, lineEnd } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, from, to, state, clip }: { effect: ConeEffect; from: Point; to: Point; state: LineState; clip: string } = $props();
  const end = $derived(lineEnd(from, to, true));
  const len = $derived(effect.r ?? Math.hypot(end.x - from.x, end.y - from.y));
  const full = $derived(conePath(from, to, effect.angle, len));
  const casting = $derived(conePath(from, to, effect.angle, Math.max(0.01, len * state.progress)));
</script>

<g clip-path="url(#{clip})">
  <path d={full} fill={palette.danger} fill-opacity={state.glow}/>
  <path d={casting} fill={palette.danger} fill-opacity={state.casting}/>
  {#if state.flash > 0}<path d={full} fill={palette.impact} fill-opacity={state.flash}/>{/if}
</g>
