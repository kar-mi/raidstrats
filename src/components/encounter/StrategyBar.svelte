<script lang="ts">
  import type { Encounter, Game } from '../../types';
  import { StrategyView } from '../../lib/StrategyView';
  import Glyph from '../ui/Glyph.svelte';
  import Select from '../ui/Select.svelte';

  let { encounter, game, view, onselect }: { encounter: Encounter; game: Game; view: StrategyView; onselect: (id: string) => void } = $props();
  const options = $derived(encounter.strategies.map(s => ({ value: s.id, label: StrategyView.label(s, game) })));
</script>

<div class="strategy-bar">
  {#if encounter.strategies.length > 1}
    <div class="strategy-picker"><span aria-hidden="true">Strategy</span><Select label="Strategy" value={view.strategy.id} {options} onchange={onselect}/></div>
  {:else}
    <span class="strategy-name"><Glyph name="book" size={17}/>{StrategyView.label(view.strategy, game)}</span>
  {/if}
  <span>Updated <time datetime={view.strategy.updated}>{view.updated}</time></span>
</div>

<style>
  .strategy-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    border-block: 1px solid var(--line);
    padding: 17px 0;
    margin-top: 27px;
  }
  .strategy-picker {
    font-size: .8125rem;
    color: #91a6b5;
    display: flex;
    gap: 13px;
    align-items: center;
  }
  .strategy-name {
    display: flex;
    gap: 10px;
    align-items: center;
  }
  @media (max-width: 1050px) {
    .strategy-bar {
      align-items: start;
      flex-direction: column;
      gap: 12px;
    }
  }
  @media (max-width: 760px) {
    .strategy-picker {
      flex-wrap: wrap;
    }
  }
</style>
