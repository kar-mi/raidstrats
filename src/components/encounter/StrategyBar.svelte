<script lang="ts">
  import type { Encounter, Game } from '../../types';
  import { StrategyView } from '../../lib/StrategyView';
  import Glyph from '../ui/Glyph.svelte';
  import Select from '../ui/Select.svelte';

  /** `rail`: render the compact, stacked picker used in the desktop side rail. */
  let { encounter, game, view, onselect, rail = false }: { encounter: Encounter; game: Game; view: StrategyView; onselect: (id: string) => void; rail?: boolean } = $props();
  const options = $derived(encounter.strategies.map(s => ({ value: s.id, label: StrategyView.label(s, game) })));
</script>

<div class="strategy-bar" class:rail>
  {#if encounter.strategies.length > 1}
    <div class="strategy-picker"><span aria-hidden="true">Strategy</span><Select label="Strategy" value={view.strategy.id} {options} onchange={onselect}/></div>
  {:else}
    <span class="strategy-name"><Glyph name="book" size={17}/>{StrategyView.label(view.strategy, game)}</span>
  {/if}
  <span class="strategy-updated">Updated <time datetime={view.strategy.updated}>{view.updated}</time></span>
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
  .strategy-updated {
    font-size: .75rem;
    color: #8298a7;
  }
  .rail {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    margin: 9px 0 24px;
    padding: 0 0 20px;
    border-top: 0;
  }
  .rail .strategy-picker {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .rail .strategy-picker > span {
    color: #728998;
    font-size: .6875rem;
    letter-spacing: .1em;
    font-weight: 650;
    text-transform: uppercase;
  }
  .rail .strategy-picker :global(.select) {
    width: 100%;
  }
  .rail .strategy-picker :global(.select-list) {
    left: auto;
    right: 0;
  }
  .rail .strategy-name {
    font-size: .875rem;
  }
  @media (max-width: 899px) {
    .strategy-bar {
      align-items: start;
      flex-direction: column;
      gap: 12px;
    }
    .strategy-picker {
      flex-wrap: wrap;
    }
  }
</style>
