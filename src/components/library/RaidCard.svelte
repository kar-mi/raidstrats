<script lang="ts">
  import type { Game, Raid } from '../../types';
  import { formatDate, pad, plural } from '../../lib/format';
  import { raidPath } from '../../lib/routes';
  import { tagNames } from '../../lib/tags';
  import Glyph from '../ui/Glyph.svelte';

  let { raid, game, position }: { raid: Raid; game: Game; position: number } = $props();
</script>

<a class="raid-card" href={raidPath(raid)}>
  <div class="card-art">
    {#if raid.image}<img src={raid.image} alt="" loading="lazy"/>{:else}<div class="art-placeholder"><Glyph name="logo" size={80}/></div>{/if}
    {#if raid.status === 'draft'}<span class="draft-badge">DRAFT</span>{/if}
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
    top: 16px;
    left: 18px;
    background: #101a23b8;
    border: 1px solid #a2c0cb33;
    border-radius: 4px;
    padding: 5px 8px;
    letter-spacing: .09em;
    font-size: .625rem;
    color: #ccdbdf;
    z-index: 1;
  }
  .card-published {
    font-size: .75rem;
    color: #8da3b2;
  }
  .card-meta {
    display: flex;
    justify-content: space-between;
    font-size: .75rem;
    color: #8da3b2;
    margin-bottom: 13px;
  }
  .card-meta > span:first-child {
    color: #8ed7c2;
  }
  .card-index {
    color: #657e8b;
    font-variant-numeric: tabular-nums;
  }
</style>
