<script lang="ts">
  import type { MechanicAnimation } from '../../types';
  import type { AnimationPlayer } from '../../lib/animation/AnimationPlayer.svelte';

  let { animation, player }: { animation: MechanicAnimation; player: AnimationPlayer } = $props();

  function keydown(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') player.step(1);
    else if (e.key === 'ArrowLeft') player.step(-1);
    else return;
    e.preventDefault();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="anim-controls" role="toolbar" tabindex="-1" aria-label="{animation.title} controls" onkeydown={keydown}>
  <div class="anim-buttons">
    <button type="button" onclick={() => player.toggle()} aria-label={player.playing ? 'Pause' : 'Play'}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d={player.playing ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'm8 5 11 7-11 7z'}/></svg>
    </button>
    <button type="button" onclick={() => player.step(-1)} disabled={player.isFirst} aria-label="Previous stop">
      <svg class="stroke-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
    </button>
    <button type="button" onclick={() => player.step(1)} disabled={player.isLast} aria-label="Next stop">
      <svg class="stroke-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
    </button>
    <button type="button" onclick={() => player.restart()} aria-label="Restart">
      <svg class="stroke-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/></svg>
    </button>
  </div>
  <ol class="anim-stops">
    {#each player.stops as stop, si (stop.id)}
      {@const current = player.frame.stopIndex === si}
      <li>
        <button type="button" class="anim-chip" class:current aria-current={current ? 'step' : undefined} aria-label="Stop {stop.id}: {stop.label}" onclick={() => player.gotoStop(si)}>{stop.id}</button>
        {#if stop.variants}
          <span class="anim-variants">
            {#each stop.variants as v (v.id)}
              <button type="button" class="anim-sub" class:current={player.frame.key === stop.id + v.id} aria-label="Stop {stop.id}, {v.label}" onclick={() => player.gotoKey(stop.id + v.id)}>{v.id} {v.label}</button>
            {/each}
          </span>
        {/if}
      </li>
    {/each}
  </ol>
</div>

<style>
  .stroke-icon {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .anim-controls {
    width: 100%;
    max-width: var(--anim-max);
    display: flex;
    flex-wrap: wrap;
    gap: 12px 18px;
    align-items: flex-start;
    justify-content: space-between;
    padding: 4px 0 16px;
  }
  .anim-buttons {
    display: flex;
    gap: 6px;
  }
  .anim-buttons button {
    background: #24333e;
    border-radius: 5px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    padding: 0;
  }
  .anim-buttons button:hover:not(:disabled) {
    background: #2e414f;
  }
  .anim-stops {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .anim-stops li {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .anim-chip {
    background: #1c2a34;
    border: 1px solid #455a67;
    border-radius: 999px;
    min-width: 38px;
    height: 38px;
    font-weight: 600;
    color: #c8d7df;
  }
  .anim-chip.current {
    background: var(--accent);
    border-color: var(--accent);
    color: #0d1a16;
  }
  .anim-variants {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
</style>
