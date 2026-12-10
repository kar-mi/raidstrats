<svelte:options namespace="svg"/>

<script lang="ts">
  import type { LightningEffect } from '../../../types';
  import type { Moment } from '../../../lib/animation/FrameTimeline';
  import { bandBolts, bandPoints, bandStrip, outsideBandPath, stretch } from '../../../lib/animation/geometry';
  import { palette } from '../../../lib/animation/palette';

  let { effect, moment, clip, square }: { effect: LightningEffect; moment: Moment; clip: string; square?: number } = $props();
  const w = $derived(effect.width ?? 30);
  // On a square arena, run the line on to the wall; the arena clip trims what overshoots.
  const ends = $derived(square === undefined ? [effect.from, effect.to] : stretch(effect.from, effect.to, square));
  const a = $derived(ends[0]), b = $derived(ends[1]);
  const s = $derived(moment.lightning(effect.hit, effect.chargeMs));
  const band = $derived(bandPoints(a, b, w));
  const outside = $derived(outsideBandPath(a, b, w, square));
  const lineBolts = $derived(bandBolts(a, b, w, false, square));
  const outsideBolts = $derived(effect.hit === 'outside' ? bandBolts(a, b, w, true, square) : []);
  const reach = $derived((w / 2) * s.fill);
  const { lightning: L } = palette;
</script>

<g clip-path="url(#{clip})">
{#if s.telegraph > 0}
  <polygon points={band} fill={palette.bait} fill-opacity={0.22 * s.telegraph} stroke={palette.bait} stroke-opacity={0.7 * s.telegraph} stroke-width=".6"/>
  <!-- Two strips close in from the long edges, darkening the line as it charges. -->
  <polygon points={bandStrip(a, b, w / 2 - reach, w / 2)} fill={palette.telegraph} fill-opacity={0.6 * s.telegraph}/>
  <polygon points={bandStrip(a, b, -w / 2, -w / 2 + reach)} fill={palette.telegraph} fill-opacity={0.6 * s.telegraph}/>
{/if}

{#if s.line > 0}
  <polygon points={band} fill={L.fill} fill-opacity={0.42 * s.line} stroke={L.glow} stroke-opacity={0.8 * s.line} stroke-width=".6"/>
  {@render bolts(lineBolts, s.line)}
  {#if effect.hit === 'line' && s.flash > 0}<polygon points={band} fill={L.bolt} fill-opacity={0.75 * s.flash}/>{/if}
{/if}

{#if s.outside > 0}
  <path d={outside} fill-rule="evenodd" fill={L.fill} fill-opacity={0.36 * s.outside} stroke={L.glow} stroke-opacity={0.8 * s.outside} stroke-width=".6"/>
  {@render bolts(outsideBolts, s.outside)}
  {#if s.flash > 0}<path d={outside} fill-rule="evenodd" fill={L.bolt} fill-opacity={0.6 * s.flash}/>{/if}
{/if}
</g>

{#snippet bolts(list: string[], alpha: number)}
  <g clip-path="url(#{clip})" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity={alpha}>
    {#each list as points, i}
      <g class="bolt" style="animation-delay: {-((i * 137) % 900)}ms">
        <polyline {points} stroke={L.glow} stroke-width="2.6" stroke-opacity=".4"/>
        <polyline {points} stroke={L.bolt} stroke-width=".7"/>
      </g>
    {/each}
  </g>
{/snippet}

<style>
  .bolt {
    animation: flicker 900ms steps(1, end) infinite;
  }
  @keyframes flicker {
    0% { opacity: 1; }
    18% { opacity: 0.25; }
    30% { opacity: 0.9; }
    52% { opacity: 0.1; }
    64% { opacity: 1; }
    82% { opacity: 0.4; }
  }
  @media (prefers-reduced-motion: reduce) {
    .bolt {
      animation: none;
      opacity: 0.7;
    }
  }
</style>
