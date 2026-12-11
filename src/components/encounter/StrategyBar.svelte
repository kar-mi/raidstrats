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
    gap: 16px;
    border-block: 1px solid var(--border-muted);
    padding: 12px 0;
    margin-top: 20px;
  }
  .strategy-picker {
    font-size: .875rem;
    color: var(--fg-muted);
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .strategy-name {
    display: flex;
    gap: 8px;
    align-items: center;
    font-weight: 600;
  }
  .strategy-updated {
    font-size: .75rem;
    color: var(--fg-muted);
  }
  .rail {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    margin: 0 0 20px;
    padding: 0 0 16px;
    border-top: 0;
  }
  .rail .strategy-picker {
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
  }
  .rail .strategy-picker > span {
    color: var(--fg-muted);
    font-size: .75rem;
    font-weight: 600;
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
      gap: 8px;
    }
    .strategy-picker {
      flex-wrap: wrap;
    }
  }
</style>
