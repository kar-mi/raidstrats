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

<style>
  .anim-options {
    width: 100%;
    max-width: 520px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 18px;
    padding: 2px 0 12px;
    border-bottom: 1px solid #24333e;
    margin-bottom: 12px;
  }
  .anim-option {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .anim-option-label {
    font-size: .6875rem;
    font-weight: 600;
    letter-spacing: .04em;
    text-transform: uppercase;
    color: #8ea3ae;
    margin-right: 2px;
  }
  .anim-option .anim-sub {
    padding: 5px 10px;
    font-size: .75rem;
  }
</style>
