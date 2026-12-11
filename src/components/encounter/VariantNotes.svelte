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
  /* Flash (attention). */
  .variant {
    display: flex;
    gap: 8px;
    align-items: baseline;
    margin: 12px 0 0;
    padding: 8px 12px;
    border: 1px solid color-mix(in srgb, var(--attention-fg) 40%, transparent);
    border-radius: var(--radius);
    background: var(--attention-muted);
    font-size: .875rem;
    color: var(--fg);
  }
  .variant .pill {
    flex-shrink: 0;
  }
</style>
