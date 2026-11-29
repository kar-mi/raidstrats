<script lang="ts">
  import type { Phase } from '../../types';
  import type { AnimationStates, Media } from '../../lib/AnimationStates.svelte';
  import MechanicAnimation from '../animation/MechanicAnimation.svelte';
  import Glyph from '../ui/Glyph.svelte';
  import DiagramFigure from './DiagramFigure.svelte';

  let { phase, states, paused, onenlarge }: { phase: Phase; states: AnimationStates; paused: boolean; onenlarge: (media: Media) => void } = $props();
</script>

<p class="phase-summary">{phase.summary}</p>
<ol class="steps">{#each phase.steps as step}<li>{step}</li>{/each}</ol>
{#if phase.roleNotes}
  <div class="role-notes">{#each phase.roleNotes as n}<div><span>{n.role}</span><p>{n.text}</p></div>{/each}</div>
{/if}
{#each phase.animations ?? [] as a (a.id)}
  <figure class="diagram anim-figure">
    <MechanicAnimation animation={a} {paused} bind:currentKey={states.keys[a.id]} bind:choices={states.choices[a.id]}/>
    <figcaption>{a.caption}<button class="anim-enlarge" onclick={() => onenlarge({ kind: 'animation', animation: a, startKey: states.keys[a.id] })} aria-label="Enlarge animation: {a.title}"><Glyph name="expand" size={16}/>Enlarge</button></figcaption>
  </figure>
{/each}
{#each phase.diagrams ?? [] as d}<DiagramFigure diagram={d} {onenlarge}/>{/each}

<style>
  .steps {
    padding-left: 24px;
    margin: 0;
    color: #b3c2cc;
    font-size: .9375rem;
    line-height: 1.8;
  }
  .role-notes {
    display: grid;
    grid-template-columns: repeat(2,minmax(0,1fr));
    gap: 14px;
    margin: 24px 0;
  }
  .phase-summary {
    font-size: .9375rem;
    margin: 14px 0 6px;
  }
  @media (max-width: 760px) {
    .role-notes {
      grid-template-columns: 1fr;
    }
  }
  .anim-enlarge {
    display: flex;
    align-items: center;
    gap: 6px;
    background: #1c2a34;
    border: 1px solid #455a67;
    border-radius: 5px;
    padding: 7px 10px;
    color: #c8d7df;
    font-size: .75rem;
    white-space: nowrap;
  }
  .anim-enlarge:hover {
    background: #26394a;
  }
</style>
