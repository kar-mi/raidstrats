<script lang="ts">
  import type { Game, Phase } from '../../types';
  import { phaseAnchor } from '../../lib/StrategyView';
  import AnchorLink from '../ui/AnchorLink.svelte';
  import HpBar from '../ui/HpBar.svelte';
  import MechanicTags from './MechanicTags.svelte';
  import PhaseBody from './PhaseBody.svelte';

  /** `all`: every phase in the strategy, for links to related phases. */
  let { phases, all, game }: { phases: Phase[]; all: Phase[]; game: Game } = $props();
</script>

<section id="repeating" class="fight-group">
  <h2>Repeating mechanics</h2>
  <p class="group-intro">These come back during the fight, and can overlap with the timeline below.</p>
  {#each phases as p (p.id)}
    <section id={phaseAnchor(p.id)} class="mechanic">
      <div class="mechanic-heading"><h3>{p.title}<AnchorLink id={phaseAnchor(p.id)} label={p.title}/><MechanicTags {game} tags={p.tags}/></h3>{#if p.hp}<HpBar windows={p.hp} approx={p.hpApprox} inline/>{/if}</div>
      <PhaseBody phase={p} {all} {game}/>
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
  @media (max-width: 899px) {
    .mechanic {
      padding: 18px;
    }
  }
</style>
