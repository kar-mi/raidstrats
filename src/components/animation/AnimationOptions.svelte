<script lang="ts">
  import type { MechanicAnimation } from '../../types';
  import type { AnimationPlayer } from '../../lib/animation/AnimationPlayer.svelte';

  let { animation, player }: { animation: MechanicAnimation; player: AnimationPlayer } = $props();
</script>

<div class="anim-options" role="group" aria-label="{animation.title} options">
  {#each player.options as o (o.id)}
    {#if o.shared}
      {@const [off, on] = o.choices}
      {@const checked = player.selected[o.id] === on.id}
      <div class="anim-option">
        <span class="anim-option-label">{o.label}</span>
        <button type="button" role="switch" aria-checked={checked} aria-label="{on.label} ({o.label}, applies to every animation on this page)" title="Applies to every animation on this page" class="anim-switch" onclick={() => player.choose(o.id, checked ? off.id : on.id)}>
          <span class:active={!checked}>{off.label}</span><span class="track" class:on={checked}><span class="knob"></span></span><span class:active={checked}>{on.label}</span>
        </button>
      </div>
    {:else}
      <div class="anim-option" role="radiogroup" aria-label={o.label}>
        <span class="anim-option-label">{o.label}</span>
        {#each o.choices as c (c.id)}
          {@const current = player.selected[o.id] === c.id}
          <button type="button" role="radio" aria-checked={current} class="anim-sub" class:current onclick={() => player.choose(o.id, c.id)}>{c.label}</button>
        {/each}
      </div>
    {/if}
  {/each}
</div>

<style>
  .anim-options {
    width: 100%;
    max-width: var(--anim-max);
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
  .anim-switch {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 6px;
    background: none;
    border: 0;
    font-size: .75rem;
    color: #8ea3ae;
  }
  .anim-switch .active {
    color: #dce8ed;
    font-weight: 600;
  }
  .anim-switch .track {
    position: relative;
    width: 34px;
    height: 18px;
    border-radius: 999px;
    background: #24333e;
    border: 1px solid #455a67;
    transition: background .15s;
  }
  .anim-switch .track.on {
    background: #5c4a2c;
    border-color: #c99a4a;
  }
  .anim-switch .knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #c8d7df;
    transition: transform .15s;
  }
  .anim-switch .track.on .knob {
    transform: translateX(16px);
    background: #e0cfae;
  }
  .anim-switch:focus-visible {
    outline: 2px solid var(--accent);
    border-radius: 5px;
  }
  .anim-option .anim-sub {
    padding: 5px 10px;
    font-size: .75rem;
  }
</style>
