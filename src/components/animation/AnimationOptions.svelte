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
    gap: 8px 16px;
    padding: 0 0 12px;
    border-bottom: 1px solid var(--border-muted);
    margin-bottom: 12px;
  }
  .anim-option {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }
  .anim-option-label {
    font-size: .75rem;
    font-weight: 600;
    color: var(--fg-muted);
    margin-right: 4px;
  }
  .anim-switch {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px;
    background: none;
    border: 0;
    border-radius: var(--radius);
    font-size: .75rem;
    color: var(--fg-muted);
  }
  .anim-switch .active {
    color: var(--fg);
    font-weight: 600;
  }
  /* Toggle switch: rounded-rectangle track, square knob. */
  .anim-switch .track {
    position: relative;
    width: 32px;
    height: 20px;
    border-radius: var(--radius);
    background: var(--control-bg);
    border: 1px solid var(--border);
    transition: background .12s, border-color .12s;
  }
  .anim-switch .track.on {
    background: var(--accent-emphasis);
    border-color: var(--accent-emphasis);
  }
  .anim-switch .knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 14px;
    height: 14px;
    border-radius: 4px;
    background: var(--fg-muted);
    transition: transform .12s;
  }
  .anim-switch .track.on .knob {
    transform: translateX(12px);
    background: var(--fg-on-emphasis);
  }
  .anim-option .anim-sub {
    height: var(--control-sm);
    padding: 0 10px;
    font-size: .75rem;
  }
</style>
