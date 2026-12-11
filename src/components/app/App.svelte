<script lang="ts">
  import type { Catalog } from '../../types';
  import { CatalogIndex } from '../../lib/CatalogIndex';
  import { gameIdFromPath, gamePath, HOME_GAME_ID, isHomeRedirect, LIBRARY_PATH, parseRoute, raidEntryPath } from '../../lib/routes';
  import EncounterPage from '../encounter/EncounterPage.svelte';
  import GameLanding from '../library/GameLanding.svelte';
  import Library from '../library/Library.svelte';
  import NotFound from './NotFound.svelte';
  import StatusPage from './StatusPage.svelte';
  import TopBar from './TopBar.svelte';

  // The game list is closed for now: the root and /games show the home game. Static hosts may not apply dist/_redirects.
  if (isHomeRedirect(location.pathname)) history.replaceState(history.state, '', gamePath(HOME_GAME_ID) + location.search + location.hash);

  let index = $state.raw<CatalogIndex>();
  let error = $state('');
  let retry = $state(0);

  $effect(() => {
    retry; // re-run when the user asks to try again
    const controller = new AbortController();
    error = '';
    fetch(LIBRARY_PATH, { signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error('The library could not be loaded.'); return r.json() as Promise<Catalog>; })
      .then(c => { index = new CatalogIndex(c); })
      .catch(e => { if (e.name !== 'AbortError') error = e.message; });
    return () => controller.abort();
  });

  const route = $derived.by(() => {
    if (!index) return undefined;
    const r = parseRoute(location.pathname, index);
    if (!r.valid || !r.raid || r.encounter) return r;
    // A bare raid URL (old links, bookmarks) opens the raid's first encounter.
    const to = raidEntryPath(r.raid);
    history.replaceState(history.state, '', to + location.search + location.hash);
    return parseRoute(to, index);
  });

  // Inside a game, every "home" link stays within that game; other games are never linked from it.
  const pathGameId = gameIdFromPath(location.pathname);
  const home = $derived(route?.game ? gamePath(route.game.id) : pathGameId && !index ? gamePath(pathGameId) : gamePath(HOME_GAME_ID));

  $effect(() => {
    if (!route) return;
    const { valid, encounter, raid, game } = route;
    document.title = `${valid ? encounter?.name ?? raid?.name ?? game?.name ?? 'Choose your game' : 'Page not found'} · RaidStrats`;
  });
</script>

<a class="skip-link" href="#main">Skip to content</a>
<TopBar {home} game={route?.game}/>

{#if !index || !route}
  <StatusPage {error} onretry={() => retry++}/>
{:else if !route.valid}
  <NotFound {index} game={route.game} raid={route.raid}/>
{:else if route.encounter && route.raid && route.game}
  {#key route.encounter.id}
    <EncounterPage {index} raid={route.raid} encounter={route.encounter} game={route.game}/>
  {/key}
{:else if route.game}
  <Library {index} game={route.game}/>
{:else}
  <GameLanding {index}/>
{/if}

<footer><a class="footer-brand" href={home}>raidstrats</a></footer>

<style>
  .skip-link {
    position: fixed;
    left: 16px;
    top: -100px;
    z-index: 20;
    display: inline-flex;
    align-items: center;
    height: var(--control-md);
    padding: 0 12px;
    background: var(--accent-emphasis);
    color: var(--fg-on-emphasis);
    border-radius: var(--radius);
    font-weight: 500;
  }
  .skip-link:focus {
    top: 8px;
  }
  .footer-brand {
    font-size: .875rem;
    font-weight: 600;
    color: var(--fg-muted);
  }
</style>
