<script lang="ts">
  import type { Game, Variant } from '../../types';
  import { tagNames } from '../../lib/tags';

  /** How a shared mechanic changes in one difficulty, labelled with the tag's name. */
  let { game, variants }: { game: Game; variants?: Variant[] } = $props();
</script>

{#each variants ?? [] as v}
  <p class="variant"><span class="pill mode">{tagNames(game, [v.tag])[0] ?? v.tag}</span><span>{v.text}</span></p>
{/each}

<style>
  .variant {
    display: flex;
    gap: 12px;
    align-items: baseline;
    margin: 14px 0 0;
    padding: 11px 14px;
    border: 1px solid #5c4a2c;
    border-radius: 5px;
    background: #2a221430;
    font-size: .875rem;
    color: #e0cfae;
  }
  .variant .pill {
    flex-shrink: 0;
  }
</style>
