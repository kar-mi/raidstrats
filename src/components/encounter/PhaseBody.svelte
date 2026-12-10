<script lang="ts">
  import type { Game, Phase } from '../../types';
  import { EncounterMedia, encounterMedia } from '../../lib/EncounterMedia.svelte';
  import { animationAnchor, phaseAnchor } from '../../lib/StrategyView';
  import MechanicAnimation from '../animation/MechanicAnimation.svelte';
  import CopyLinkButton from '../ui/CopyLinkButton.svelte';
  import Glyph from '../ui/Glyph.svelte';
  import DiagramFigure from './DiagramFigure.svelte';
  import VariantNotes from './VariantNotes.svelte';

  /** `all`: every phase in the strategy, to name related phases. */
  let { phase, all, game }: { phase: Phase; all: Phase[]; game: Game } = $props();
  const media = encounterMedia();
  const related = $derived((phase.related ?? []).flatMap(id => all.filter(p => p.id === id)));
</script>

<p class="phase-summary">{phase.summary}</p>
{#if phase.steps}<ol class="steps">{#each phase.steps as step}<li>{step}</li>{/each}</ol>{/if}
<VariantNotes {game} variants={phase.variants}/>
{#if related.length}<p class="phase-related">See also: {#each related as r, i (r.id)}{i ? ', ' : ''}<a href="#{phaseAnchor(r.id)}">{r.title}</a>{/each}</p>{/if}
{#if phase.roleNotes}
  <div class="role-notes">{#each phase.roleNotes as n}<div><span>{n.role}</span><p>{n.text}</p></div>{/each}</div>
{/if}
{#each phase.animations ?? [] as a (a.id)}
  <figure class="diagram anim-figure" id={animationAnchor(a.id)}>
    <MechanicAnimation animation={a} paused={media.paused} bind:currentKey={media.keys[a.id]} bind:choices={() => media.choicesFor(a), c => media.setChoices(a, c ?? {})}/>
    <figcaption>{a.caption}<span class="anim-actions"><CopyLinkButton class="anim-action" href={() => EncounterMedia.pageHref(animationAnchor(a.id))} label={a.title}/><button class="anim-action" onclick={() => media.enlarge({ kind: 'animation', animation: a, startKey: media.keys[a.id] })} aria-label="Enlarge animation: {a.title}" title="Enlarge"><Glyph name="expand" size={16}/></button></span></figcaption>
  </figure>
{/each}
{#each phase.diagrams ?? [] as d}<DiagramFigure diagram={d}/>{/each}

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
    grid-template-columns: repeat(auto-fit,minmax(min(280px,100%),1fr));
    gap: 14px;
    margin: 24px 0;
  }
  .phase-summary,
  .steps,
  .phase-related {
    max-width: var(--measure);
  }
  .phase-related {
    font-size: .875rem;
    margin: 6px 0 14px;
  }
  .phase-summary {
    font-size: .9375rem;
    margin: 14px 0 6px;
  }
  .anim-actions {
    display: flex;
    gap: 8px;
    flex-shrink: 0;
  }
  .anim-actions :global(.anim-action) {
    display: flex;
    background: #1c2a34;
    border: 1px solid #455a67;
    border-radius: 5px;
    padding: 7px;
    color: #c8d7df;
  }
  .anim-actions :global(.anim-action:hover) {
    background: #26394a;
  }
</style>
