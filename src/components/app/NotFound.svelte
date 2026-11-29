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

<style>
  .not-found {
    position: relative;
    overflow: hidden;
  }
  .not-found-code {
    position: absolute;
    top: 40px;
    right: 32px;
    font-size: clamp(7rem,22vw,15rem);
    font-weight: 800;
    letter-spacing: -.08em;
    line-height: 1;
    color: transparent;
    -webkit-text-stroke: 1px #26313c;
    pointer-events: none;
    user-select: none;
  }
  .not-found-path {
    margin-top: 10px;
    font-size: .8125rem;
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .not-found-path code {
    font-family: ui-monospace,SFMono-Regular,Consolas,monospace;
    color: #c4d2dc;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 2px 6px;
  }
  .not-found-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 25px;
  }
  .status-page .not-found-actions .button {
    margin-top: 0;
  }
  .not-found-games {
    margin-top: 56px;
    max-width: 560px;
  }
  .not-found-games ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 10px;
  }
  .not-found-games a {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 14px 16px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    color: #d4e3e7;
    font-size: .9375rem;
  }
  .not-found-games a:hover {
    border-color: #3a4a57;
    background: #17232b;
  }
  .not-found-games small {
    display: block;
    color: var(--muted);
    font-size: .75rem;
    margin-top: 2px;
  }
  @media (max-width: 760px) {
    .status-page.not-found {
      padding: 64px 16px;
    }
    .not-found-code {
      top: 24px;
      right: 16px;
    }
  }
</style>
