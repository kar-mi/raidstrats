<script lang="ts">
  import type { Phase } from '../../types';
  import type { AnimationStates, Media } from '../../lib/AnimationStates.svelte';
  import AnchorLink from '../ui/AnchorLink.svelte';
  import HpBar from '../ui/HpBar.svelte';
  import PhaseBody from './PhaseBody.svelte';

  let { phases, states, paused, onenlarge }: { phases: Phase[]; states: AnimationStates; paused: boolean; onenlarge: (media: Media) => void } = $props();
</script>

<section id="repeating" class="fight-group">
  <h2>Repeating mechanics</h2>
  <p class="group-intro">These come back during the fight, and can overlap with the timeline below.</p>
  {#each phases as p (p.id)}
    <section id="phase-{p.id}" class="mechanic">
      <div class="mechanic-heading"><h3>{p.title}<AnchorLink id="phase-{p.id}" label={p.title}/></h3>{#if p.hp}<HpBar windows={p.hp} approx={p.hpApprox} inline/>{/if}</div>
      <PhaseBody phase={p} {states} {paused} {onenlarge}/>
    </section>
  {/each}
</section>

<style>
  .mechanic {
    border: 1px solid var(--line);
    border-radius: 7px;
    padding: 22px 24px;
    margin-top: 16px;
    background: #121921;
  }
  .mechanic-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 14px 24px;
    flex-wrap: wrap;
  }
  @media (max-width: 760px) {
    .mechanic {
      padding: 18px;
    }
  }
</style>
