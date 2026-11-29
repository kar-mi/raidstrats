<script lang="ts">
  import type { Game, Raid } from '../../types';
  import type { CatalogIndex } from '../../lib/CatalogIndex';
  import { gamePath, raidPath } from '../../lib/routes';
  import Glyph from '../ui/Glyph.svelte';

  // `game` / `raid` are the deepest valid parts of the requested URL, if any.
  // Inside a game the page only links within that game; the game list shows only outside one.
  let { index, game, raid }: { index: CatalogIndex; game?: Game; raid?: Raid } = $props();

  const path = decodeURIComponentSafe(location.pathname);

  function decodeURIComponentSafe(value: string) { try { return decodeURIComponent(value); } catch { return value; } }
</script>

<main id="main" class="status-page not-found">
  <div class="not-found-code" aria-hidden="true">404</div>
  <span class="eyebrow">404 / OFF THE MAP</span>
  <h1>Page not found.</h1>
  <p>This guide may have moved, or the link is incomplete.</p>
  <p class="not-found-path">No page at <code>{path}</code></p>

  <div class="not-found-actions">
    {#if raid}
      <a class="button" href={raidPath(raid)}>Back to {raid.name}</a>
    {/if}
    {#if game}
      <a class="button {raid ? 'secondary' : ''}" href={gamePath(game.id)}>{raid ? `All ${game.name} raids` : `Back to ${game.name} raids`}</a>
    {:else}
      <a class="button" href="/">Return to games</a>
    {/if}
  </div>

  {#if !game && index.games.length}
    <nav class="not-found-games" aria-labelledby="not-found-games-heading">
      <span class="eyebrow" id="not-found-games-heading">OR PICK A FIELD GUIDE</span>
      <ul>
        {#each index.games as g (g.id)}
          <li><a href={gamePath(g.id)}><Glyph name="book" size={17}/><span>{g.name}{#if g.tagline}<small>{g.tagline}</small>{/if}</span></a></li>
        {/each}
      </ul>
    </nav>
  {/if}
</main>
