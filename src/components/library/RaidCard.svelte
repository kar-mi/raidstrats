<script lang="ts">
  import type { Game, Raid } from '../../types';
  import { formatDate, pad, plural } from '../../lib/format';
  import { raidEntryPath } from '../../lib/routes';
  import { tagNames } from '../../lib/tags';
  import Glyph from '../ui/Glyph.svelte';

  let { raid, game, position }: { raid: Raid; game: Game; position: number } = $props();
</script>

<a class="raid-card" href={raidEntryPath(raid)}>
  <div class="card-art">
    {#if raid.image}<img src={raid.image} alt="" loading="lazy"/>{:else}<div class="art-placeholder"></div>{/if}
    {#if raid.status === 'draft'}<span class="draft-badge">Draft</span>{/if}
    <span class="card-game">{game.name}</span>
  </div>
  <div class="card-content">
    <div class="card-meta"><span>{tagNames(game, raid.tags).join(' · ') || (raid.difficulty ?? 'Raid guide')}</span><span>{plural(raid.encounters.length, 'encounter')}</span></div>
    <h3>{raid.name}</h3>
    <p>{raid.description}</p>
    {#if raid.published}<p class="card-published">Published <time datetime={raid.published}>{formatDate(raid.published)}</time></p>{/if}
    <div class="card-bottom"><span><Glyph name="book" size={16}/> Explore raid guide</span><span class="card-index">{pad(position)}</span></div>
  </div>
</a>

<style>
  .draft-badge {
    position: absolute;
    top: 12px;
    left: 12px;
    display: inline-flex;
    align-items: center;
    height: 20px;
    padding: 0 7px;
    background: var(--bg);
    border: 1px solid color-mix(in srgb, var(--attention-fg) 50%, transparent);
    border-radius: var(--radius-full);
    font-size: .75rem;
    font-weight: 500;
    color: var(--attention-fg);
    z-index: 1;
  }
  .card-published {
    font-size: .75rem;
    color: var(--fg-muted);
  }
  .card-meta {
    display: flex;
    justify-content: space-between;
    font-size: .75rem;
    color: var(--fg-muted);
    margin-bottom: 8px;
  }
  .card-index {
    color: var(--fg-subtle);
    font-variant-numeric: tabular-nums;
  }
</style>
