<script lang="ts">
  import { attackAnchor, phaseAnchor, type StrategyView } from '../../lib/StrategyView';
  import type { Game } from '../../types';
  import { pad } from '../../lib/format';
  import AnchorLink from '../ui/AnchorLink.svelte';
  import Glyph from '../ui/Glyph.svelte';
  import HpBar from '../ui/HpBar.svelte';
  import MechanicTags from './MechanicTags.svelte';
  import PhaseBody from './PhaseBody.svelte';

  let { view, game }: { view: StrategyView; game: Game } = $props();
</script>

<section id="timeline" class="fight-group">
  <h2>Fight timeline</h2>
  <ol class="timeline">
    {#each view.timeline as p, i (p.id)}
      {@const unlocked = view.unlockedAt(p)}
      <li id={phaseAnchor(p.id)} class="timeline-entry">
        <div class="timeline-marker">{#if p.hp}<HpBar windows={p.hp} approx={p.hpApprox}/>{:else}<span class="phase-number">{pad(i + 1)}</span>{/if}</div>
        <div class="timeline-body">
          <h3>{p.title}<AnchorLink id={phaseAnchor(p.id)} label={p.title}/><MechanicTags {game} tags={p.tags}/></h3>
          <PhaseBody phase={p} all={view.strategy.phases} {game}/>
          {#if unlocked.length}
            <p class="unlocks"><Glyph name="check" size={16}/><span>New attacks from here: {#each unlocked as a, ai (a.id)}{ai ? ', ' : ''}<a href="#{attackAnchor(a.id)}">{a.name}</a>{/each}</span></p>
          {/if}
        </div>
      </li>
    {/each}
  </ol>
</section>

<style>
  .timeline {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
  }
  .timeline-entry {
    display: grid;
    grid-template-columns: 150px minmax(0,1fr);
    gap: 26px;
    scroll-margin-top: 25px;
  }
  .timeline-marker {
    padding-top: 4px;
  }
  .timeline-body {
    position: relative;
    padding: 0 0 38px 28px;
    border-left: 1px solid #2c3a46;
  }
  .timeline-body:before {
    content: '';
    position: absolute;
    left: -7px;
    top: 5px;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: var(--bg);
    border: 2px solid #e0605c;
  }
  .timeline-entry:last-child .timeline-body {
    padding-bottom: 0;
  }
  .unlocks {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    margin-top: 20px;
    padding: 12px 14px;
    border: 1px solid #4a3634;
    border-radius: 5px;
    background: #2a1a1830;
    font-size: .875rem;
    color: #d9b8b2;
  }
  @media (max-width: 899px) {
    .timeline-entry {
      grid-template-columns: 1fr;
      gap: 12px;
    }
    .timeline-marker {
      padding-left: 28px;
      max-width: 220px;
    }
    .timeline-body {
      padding-bottom: 30px;
    }
  }
</style>
