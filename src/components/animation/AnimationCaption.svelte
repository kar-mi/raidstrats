<script lang="ts">
  import { fade } from 'svelte/transition';
  import type { AnimationPlayer } from '../../lib/animation/AnimationPlayer.svelte';

  let { player }: { player: AnimationPlayer } = $props();
  const key = $derived(`${player.frame.key}|${player.frame.caption}`);
  const ms = (n: number) => (player.reduced ? 0 : n);
</script>

<div class="anim-caption">
  <!-- Every caption sits invisibly in the same grid cell, so the box keeps the tallest one's height and nothing below it jumps. -->
  {#each player.allCaptions as c}<p class="anim-caption-sizer" aria-hidden="true"><strong>{c.title}</strong> {c.text}</p>{/each}
  {#key key}
    <p class="anim-caption-text" aria-hidden="true" in:fade={{ duration: ms(260), delay: ms(90) }} out:fade={{ duration: ms(160) }}><strong>{player.title}</strong> {player.frame.caption}</p>
  {/key}
  <p class="sr-only" aria-live="polite">{player.title} {player.frame.caption}</p>
</div>

<style>
  .anim-caption {
    width: 100%;
    max-width: var(--anim-max);
    margin: 12px 0;
    display: grid;
    padding: 8px 12px;
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }
  .anim-caption > p:not(.sr-only) {
    grid-area: 1/1;
    margin: 0;
    color: var(--fg-muted);
    font-size: .8125rem;
    line-height: 1.5;
  }
  .anim-caption-sizer {
    visibility: hidden;
  }
  .anim-caption strong {
    color: var(--fg);
    font-weight: 600;
  }
</style>
