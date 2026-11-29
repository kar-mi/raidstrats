<script lang="ts">
  import type { Game, Raid } from '../../types';
  import { pad, raidPath } from '../../lib/routes';
  import { tagNames } from '../../lib/tags';
  import Glyph from '../ui/Glyph.svelte';

  let { raid, game, position }: { raid: Raid; game: Game; position: number } = $props();
</script>

<a class="raid-card" href={raidPath(raid)}>
  <div class="card-art">
    {#if raid.image}<img src={raid.image} alt="" loading="lazy"/>{:else}<div class="art-placeholder"><Glyph name="logo" size={80}/></div>{/if}
    {#if raid.sample}<span class="sample-badge">SAMPLE RAID</span>{/if}
    <span class="card-game">{game.name}</span>
  </div>
  <div class="card-content">
    <div class="card-meta"><span>{tagNames(game, raid.tags).join(' · ') || (raid.difficulty ?? 'Raid guide')}</span><span>{raid.encounters.length} encounters</span></div>
    <h3>{raid.name}</h3>
    <p>{raid.description}</p>
    <div class="card-bottom"><span><Glyph name="book" size={16}/> Explore raid guide</span><span class="card-index">{pad(position)}</span></div>
  </div>
</a>
