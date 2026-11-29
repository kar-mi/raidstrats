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
    <figcaption>
      {a.caption}
      <button class="anim-enlarge" onclick={() => onenlarge({ kind: 'animation', animation: a, startKey: states.keys[a.id] })} aria-label="Enlarge animation: {a.title}"><Glyph name="expand" size={16}/>Enlarge</button>
    </figcaption>
  </figure>
{/each}
{#each phase.diagrams ?? [] as d}<DiagramFigure diagram={d} {onenlarge}/>{/each}
