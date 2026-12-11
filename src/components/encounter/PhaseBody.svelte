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
    color: var(--fg);
    font-size: 1rem;
    line-height: 1.6;
  }
  .role-notes {
    display: grid;
    grid-template-columns: repeat(auto-fit,minmax(min(280px,100%),1fr));
    gap: 12px;
    margin: 20px 0;
  }
  .phase-summary,
  .steps,
  .phase-related {
    max-width: var(--measure);
  }
  .phase-related {
    font-size: .875rem;
    margin: 4px 0 12px;
  }
  .phase-summary {
    font-size: 1rem;
    color: var(--fg);
    margin: 12px 0 4px;
  }
  .anim-actions {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
  }
  .anim-actions :global(.anim-action) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--control-md);
    height: var(--control-md);
    padding: 0;
    background: transparent;
    border: 0;
    border-radius: var(--radius);
    color: var(--fg-muted);
  }
  .anim-actions :global(.anim-action:hover) {
    background: var(--neutral-muted);
    color: var(--fg);
  }
</style>
