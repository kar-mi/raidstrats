<script lang="ts">
  import { untrack } from 'svelte';
  import type { MechanicAnimation } from '../../types';
  import { AnimationPlayer } from '../../lib/animation/AnimationPlayer.svelte';
  import type { Choices } from '../../lib/animation/FrameResolver';
  import { Grid } from '../../lib/animation/Grid';
  import { palette } from '../../lib/animation/palette';
  import Arena from './Arena.svelte';
  import ActorToken from './ActorToken.svelte';
  import AnimationCaption from './AnimationCaption.svelte';
  import AnimationControls from './AnimationControls.svelte';
  import AnimationOptions from './AnimationOptions.svelte';
  import CastBar from './CastBar.svelte';
  import Arrow from './effects/Arrow.svelte';
  import Band from './effects/Band.svelte';
  import Beam from './effects/Beam.svelte';
  import Burst from './effects/Burst.svelte';
  import Cone from './effects/Cone.svelte';
  import Donut from './effects/Donut.svelte';
  import Lightning from './effects/Lightning.svelte';
  import Lane from './effects/Lane.svelte';
  import Line from './effects/Line.svelte';
  import Orb from './effects/Orb.svelte';
  import Puddle from './effects/Puddle.svelte';
  import Ring from './effects/Ring.svelte';
  import Shot from './effects/Shot.svelte';
  import Slice from './effects/Slice.svelte';
  import Sweep from './effects/Sweep.svelte';
  import Tiles from './effects/Tiles.svelte';
  import Tornado from './effects/Tornado.svelte';

  let { animation, startKey, paused = false, large = false, currentKey = $bindable(), choices = $bindable() }:
    { animation: MechanicAnimation; startKey?: string; paused?: boolean; large?: boolean; currentKey?: string; choices?: Choices } = $props();

  const uid = Math.random().toString(36).slice(2, 8);
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const player = new AnimationPlayer(
    { animation: () => animation, choices: () => choices, setChoices: c => (choices = c) },
    reduced,
    untrack(() => startKey),
  );
  const grid = $derived(animation.grid ? new Grid(animation.grid) : undefined);
  // Room around the arena for the compass letters.
  const view = $derived(grid ? grid.wall + 16 : 120);
  // Crystals go under the other tokens, so their circles never cover a player.
  const drawOrder = $derived([...animation.actors.filter(a => a.kind === 'crystal'), ...animation.actors.filter(a => a.kind !== 'crystal')]);
  const frame = $derived(player.frame);
  const moment = $derived(player.moment);

  // A shared option (e.g. Normal/Hard) can be switched from another animation: start over when the choices change.
  let lastChoices = untrack(() => JSON.stringify(player.selected));
  $effect(() => {
    const now = JSON.stringify(player.selected);
    if (now === lastChoices) return;
    lastChoices = now;
    untrack(() => player.restart(player.playing));
  });
  $effect(() => { currentKey = frame.key; });
  $effect(() => { if (paused) player.pause(); });
  $effect(() => player.run());
</script>

<div class="anim" class:anim-large={large}>
  <svg viewBox="{-view} {-view} {view * 2} {view * 2}" role="img" aria-label="{animation.title}: top-down view of the arena. {frame.caption}">
    <Arena {grid} lines={animation.gridLines !== false} border={animation.border} {uid} {view} radius={animation.radius}>
      {#snippet floor()}
        {#each frame.effects as e}
          {#if e.kind === 'tiles' && e.tone !== 'bait' && grid}<Tiles effect={e} {grid} alpha={moment.effectAlpha}/>
          {:else if e.kind === 'donut'}<Donut effect={e} clip="arena-{uid}" flash={moment.areaFlash}/>{/if}
        {/each}
      {/snippet}
    </Arena>

    {#each frame.effects as e}
      {#if e.kind === 'tiles' && e.tone === 'bait' && grid}<Tiles effect={e} {grid} alpha={moment.effectAlpha}/>{/if}
    {/each}
    {#each frame.effects as e}
      {#if e.kind === 'ring'}<Ring effect={e} {moment}/>
      {:else if e.kind === 'band'}<Band effect={e} alpha={e.steady ? 1 : moment.effectAlpha} clip="arena-{uid}"/>
      {:else if e.kind === 'lane'}<Lane effect={e} from={player.at(e.from)} to={player.at(e.to)} clip="arena-{uid}"/>
      {:else if e.kind === 'lightning'}<Lightning effect={e} {moment} clip="arena-{uid}" square={grid?.wall}/>
      {:else if e.kind === 'sweep'}<Sweep effect={e} {moment} clip="arena-{uid}" reach={grid ? grid.wall * Math.SQRT2 : undefined}/>
      {:else if e.kind === 'beam'}<Beam effect={e} from={player.at(e.from)} {moment} clip="arena-{uid}"/>
      {:else if e.kind === 'tornado'}<Tornado effect={e} {moment}/>
      {:else if e.kind === 'orb'}<Orb at={player.at(e.at)} color={e.color} eye={e.eye} order={e.order}/>
      {:else if e.kind === 'slice'}<Slice effect={e} from={player.at(e.from)} {moment} clip="arena-{uid}"/>
      {:else if e.kind === 'shot'}<Shot from={player.at(e.from)} to={player.at(e.to)} alpha={moment.shotAlpha}/>
      {:else if e.kind === 'puddle'}<Puddle at={player.at(e.at)} r={e.r} tone={e.tone} pulse={e.pulse} alpha={e.steady || e.tone === 'yellow' ? 1 : moment.puddleAlpha} flash={moment.areaFlash}/>
      {:else if e.kind === 'arrow'}<Arrow from={player.at(e.from)} to={player.at(e.to)} alpha={moment.arrowAlpha} marker="head-{uid}"/>
      {/if}
    {/each}
    {#each frame.effects as e}
      {#if e.kind === 'line'}<Line effect={e} from={player.at(e.from)} to={player.at(e.to)} intercept={e.interceptedBy ? player.at(e.interceptedBy) : undefined} state={moment.line}/>
      {:else if e.kind === 'cone'}<Cone effect={e} from={player.at(e.from)} to={player.at(e.to)} {moment} clip="arena-{uid}"/>{/if}
    {/each}

    <!-- Bursts go over the cones, so red never hides one. -->
    {#each frame.effects as e}
      {#if e.kind === 'burst'}<Burst at={player.at(e.at)} {moment}/>{/if}
    {/each}

    <!-- Color rings go under every token, so a tight group's rings never cover a label. -->
    {#each animation.actors as a (a.id)}
      {@const state = frame.actors[a.id]}
      {@const ring = player.shownColor(a.id)}
      {#if a.kind === 'player' && ring && !state.hidden}
        <circle cx={player.positions[a.id].x} cy={player.positions[a.id].y} r="9" fill="none" stroke={palette.colors[ring]} stroke-width="2.2"/>
      {/if}
    {/each}
    {#each drawOrder as a (a.id)}
      {#if !frame.actors[a.id].hidden}
        <ActorToken actor={a} state={frame.actors[a.id]} at={player.positions[a.id]} dead={player.shownDead(a.id)} cracked={player.shown(a.id, 'cracked')} invuln={player.shown(a.id, 'invuln')} color={player.shownColor(a.id)}/>
      {/if}
    {/each}
    {#if frame.cast}<CastBar cast={frame.cast} left={moment.castLeft} at={player.at(frame.cast.under)}/>{/if}
    <!-- Look pointers go on top, so a tight group never hides them. -->
    {#each animation.actors as a (a.id)}
      {@const state = frame.actors[a.id]}
      {#if state.facing !== undefined && !state.hidden}
        <!-- A boss's pointer sits just outside its larger token. -->
        <path d={a.kind !== 'boss' ? 'M-3.5-5 0-12 3.5-5Z' : a.small ? 'M-4-11 0-18 4-11Z' : 'M-4-15 0-22 4-15Z'} transform="translate({player.positions[a.id].x} {player.positions[a.id].y}) rotate({state.facing})" fill={palette.facing} stroke={palette.outline} stroke-width=".6"/>
      {/if}
    {/each}
  </svg>

  <AnimationCaption {player}/>
  {#if animation.options?.length}<AnimationOptions {animation} {player}/>{/if}
  <AnimationControls {animation} {player}/>
</div>

<style>
  .anim {
    background: var(--bg); /* dark in both themes; matches the arena's palette.background */
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 16px 16px 0;
    color: var(--fg);
  }
  .anim-large {
    padding-top: 0;
  }
  @media (max-width: 560px) {
    .anim {
      padding: 12px 12px 0;
    }
  }
</style>
