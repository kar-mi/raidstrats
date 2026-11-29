<script lang="ts">
  import type { CatalogIndex } from '../../lib/CatalogIndex';
  import { plural } from '../../lib/format';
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
            <div class="card-bottom"><span><Glyph name="book" size={16}/> Explore {game.name}</span><span>{plural(raids.length, 'raid')}</span></div>
          </div>
        </a>
      {/each}
    </div>
  </section>
</main>

<style>
  .game-landing {
    min-height: calc(100vh - 166px);
    padding-bottom: 64px;
  }
  .landing-intro {
    padding: 70px 0 48px;
    border-bottom: 1px solid var(--line);
  }
  .landing-intro h1 {
    margin: 24px 0;
    max-width: 950px;
  }
  .landing-intro h1 span {
    color: #8e9eac;
  }
  .landing-intro p {
    max-width: 650px;
  }
  .game-grid {
    grid-template-columns: repeat(auto-fit,minmax(min(100%,340px),1fr));
  }
  .game-card {
    max-width: 620px;
  }
  .game-card .card-content p {
    min-height: 0;
  }
  .game-card .card-content h3 {
    font-size: 1.8rem;
  }
  .game-card .card-bottom {
    gap: 16px;
    flex-wrap: wrap;
  }
  @media (max-width: 760px) {
    .landing-intro {
      padding: 42px 0 32px;
    }
    .landing-intro h1 {
      font-size: clamp(2rem,7vw,3rem);
    }
    .game-landing {
      padding-bottom: 40px;
    }
    .game-card {
      max-width: none;
    }
  }
</style>
