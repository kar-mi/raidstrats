<script lang="ts">
  import type { CatalogIndex } from '../../lib/CatalogIndex';
  import { gamePath } from '../../lib/routes';
  import Glyph from '../ui/Glyph.svelte';

  let { index }: { index: CatalogIndex } = $props();
</script>

<main id="main" class="library game-landing">
  <section class="landing-intro">
    <div class="eyebrow"><span class="small-rule"></span> YOUR NEXT CLEAR STARTS HERE</div>
    <h1>Every game. A shared plan.<br/><span>Choose your next adventure.</span></h1>
    <p>Find your game, explore its raids, and get your group ready for the next pull.</p>
  </section>
  <section aria-labelledby="games-heading">
    <div class="section-heading"><div><span class="eyebrow">THE FIELD GUIDES</span><h2 id="games-heading">Choose your game</h2></div><p>One home for every raid group.</p></div>
    <div class="raid-grid game-grid">
      {#each index.games as game (game.id)}
        {@const raids = index.raidsFor(game.id)}
        {@const artwork = raids.find(r => r.image)?.image}
        <a class="raid-card game-card" href={gamePath(game.id)}>
          <div class="card-art">
            {#if artwork}<img src={artwork} alt=""/>{:else}<div class="art-placeholder"><Glyph name="logo" size={80}/></div>{/if}
            <span class="card-game">RAID FIELD GUIDE</span>
          </div>
          <div class="card-content">
            <h3>{game.name}</h3>
            {#if game.tagline}<p>{game.tagline}</p>{/if}
            <div class="card-bottom"><span><Glyph name="book" size={16}/> Explore {game.name}</span><span>{raids.length} {raids.length === 1 ? 'raid' : 'raids'}</span></div>
          </div>
        </a>
      {/each}
    </div>
  </section>
</main>
