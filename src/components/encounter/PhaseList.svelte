<script lang="ts">
  import type { Game, Phase } from '../../types';
  import { pad } from '../../lib/format';
  import { phaseAnchor } from '../../lib/StrategyView';
  import AnchorLink from '../ui/AnchorLink.svelte';
  import MechanicTags from './MechanicTags.svelte';
  import PhaseBody from './PhaseBody.svelte';

  let { phases, game }: { phases: Phase[]; game: Game } = $props();
</script>

<div class="phases">
  {#each phases as p, i (p.id)}
    <section id={phaseAnchor(p.id)} class="phase">
      <div class="phase-heading"><span class="phase-number">{pad(i + 1)}</span><div><span class="eyebrow">PHASE {i + 1}</span><h2>{p.title}<AnchorLink id={phaseAnchor(p.id)} label={p.title}/><MechanicTags {game} tags={p.tags}/></h2></div></div>
      <PhaseBody phase={p} all={phases} {game}/>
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
