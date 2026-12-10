<script lang="ts">
  import type { Game, Raid } from '../../types';
  import type { CatalogIndex } from '../../lib/CatalogIndex';
  import { gamePath, HOME_GAME_ID, raidEntryPath } from '../../lib/routes';

  // `game` / `raid` are the deepest valid parts of the requested URL, if any.
  // The page only links within a game: its own, or the home game while the game list is closed.
  let { index, game, raid }: { index: CatalogIndex; game?: Game; raid?: Raid } = $props();

  const homeGame = $derived(index.game(HOME_GAME_ID));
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
      <a class="button" href={raidEntryPath(raid)}>Back to {raid.name}</a>
    {/if}
    {#if game}
      <a class="button {raid ? 'secondary' : ''}" href={gamePath(game.id)}>{raid ? `All ${game.name} raids` : `Back to ${game.name} raids`}</a>
    {:else}
      <a class="button" href={gamePath(HOME_GAME_ID)}>Back to {homeGame?.name ?? 'the'} raids</a>
    {/if}
  </div>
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
  @media (max-width: 899px) {
    .status-page.not-found {
      padding: 64px 16px;
    }
    .not-found-code {
      top: 24px;
      right: 16px;
    }
  }
</style>
