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
