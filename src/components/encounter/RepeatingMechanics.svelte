<script lang="ts">
  import type { Phase } from '../../types';
  import type { AnimationStates, Media } from '../../lib/AnimationStates.svelte';
  import HpBar from '../ui/HpBar.svelte';
  import PhaseBody from './PhaseBody.svelte';

  let { phases, states, paused, onenlarge }: { phases: Phase[]; states: AnimationStates; paused: boolean; onenlarge: (media: Media) => void } = $props();
</script>

<section id="repeating" class="fight-group">
  <h2>Repeating mechanics</h2>
  <p class="group-intro">These come back during the fight, and can overlap with the timeline below.</p>
  {#each phases as p (p.id)}
    <section id="phase-{p.id}" class="mechanic">
      <div class="mechanic-heading"><h3>{p.title}</h3>{#if p.hp}<HpBar windows={p.hp} approx={p.hpApprox}/>{/if}</div>
      <PhaseBody phase={p} {states} {paused} {onenlarge}/>
    </section>
  {/each}
</section>
