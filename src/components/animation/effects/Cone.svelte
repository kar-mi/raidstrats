<svelte:options namespace="svg"/>

<script lang="ts">
  import type { ConeEffect, Point } from '../../../types';
  import type { Moment } from '../../../lib/animation/FrameTimeline';
  import { conePath, lineEnd } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, from, to, moment, clip }: { effect: ConeEffect; from: Point; to: Point; moment: Moment; clip: string } = $props();
  const s = $derived(moment.cone(effect.stage, effect.fill, effect.chargeMs));
  const yellow = $derived(effect.tone === 'yellow');
  const warn = $derived(effect.tone === 'red' ? palette.danger : palette.bait);
  const end = $derived(lineEnd(from, to, true));
  const len = $derived(effect.r ?? Math.hypot(end.x - from.x, end.y - from.y));
  const full = $derived(conePath(from, to, effect.angle, len));
  // A single front spreads out from the source as the telegraph charges.
  const front = $derived(conePath(from, to, effect.angle, Math.max(0.01, len * s.fill)));
</script>

<g clip-path="url(#{clip})">
  {#if s.telegraph > 0}
    <path d={full} fill={warn} fill-opacity={0.22 * s.telegraph} stroke={warn} stroke-opacity={0.7 * s.telegraph} stroke-width=".6"/>
    <path d={front} fill={effect.tone === 'red' ? palette.danger : palette.telegraph} fill-opacity={0.6 * s.telegraph}/>
  {/if}
  {#if s.hit > 0}
    <path d={full} fill={yellow ? palette.bait : palette.danger} fill-opacity={0.4 * s.hit} stroke={yellow ? palette.bait : palette.dangerLight} stroke-opacity={0.8 * s.hit} stroke-width=".6"/>
    {#if s.flash > 0}<path d={full} fill={yellow ? palette.flash : palette.impact} fill-opacity={0.8 * s.flash}/>{/if}
  {/if}
</g>
