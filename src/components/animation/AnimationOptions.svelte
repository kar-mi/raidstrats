<script lang="ts">
  import type { MechanicAnimation } from '../../types';
  import type { AnimationPlayer } from '../../lib/animation/AnimationPlayer.svelte';

  let { animation, player }: { animation: MechanicAnimation; player: AnimationPlayer } = $props();
</script>

<div class="anim-options" role="group" aria-label="{animation.title} options">
  {#each animation.options ?? [] as o (o.id)}
    <div class="anim-option" role="radiogroup" aria-label={o.label}>
      <span class="anim-option-label">{o.label}</span>
      {#each o.choices as c (c.id)}
        {@const current = player.selected[o.id] === c.id}
        <button type="button" role="radio" aria-checked={current} class="anim-sub" class:current onclick={() => player.choose(o.id, c.id)}>{c.label}</button>
      {/each}
    </div>
  {/each}
</div>
