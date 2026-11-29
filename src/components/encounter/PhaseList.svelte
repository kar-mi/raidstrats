<script lang="ts">
  import type { Phase } from '../../types';
  import type { AnimationStates, Media } from '../../lib/AnimationStates.svelte';
  import { pad } from '../../lib/routes';
  import AnchorLink from '../ui/AnchorLink.svelte';
  import PhaseBody from './PhaseBody.svelte';

  let { phases, states, paused, onenlarge }: { phases: Phase[]; states: AnimationStates; paused: boolean; onenlarge: (media: Media) => void } = $props();
</script>

<div class="phases">
  {#each phases as p, i (p.id)}
    <section id="phase-{p.id}" class="phase">
      <div class="phase-heading"><span class="phase-number">{pad(i + 1)}</span><div><span class="eyebrow">PHASE {i + 1}</span><h2>{p.title}<AnchorLink id="phase-{p.id}" label={p.title}/></h2></div></div>
      <PhaseBody phase={p} {states} {paused} {onenlarge}/>
    </section>
  {/each}
</div>

<style>
  .phase {
    border-top: 1px solid var(--line);
    margin-top: 35px;
    padding-top: 30px;
  }
  .phase-heading {
    display: flex;
    gap: 16px;
    align-items: center;
  }
  .phase-heading .eyebrow {
    font-size: .625rem;
    color: #7d95a5;
  }
</style>
