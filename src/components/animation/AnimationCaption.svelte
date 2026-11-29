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
