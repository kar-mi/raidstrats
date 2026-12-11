<script lang="ts">
  import type { Catalog } from '../../types';
  import { CatalogIndex } from '../../lib/CatalogIndex';
  import { gamePath, legacyRedirect, LIBRARY_PATH, parseRoute, raidEntryPath, typePath } from '../../lib/routes';
  import EncounterPage from '../encounter/EncounterPage.svelte';
  import Library from '../library/Library.svelte';
  import NotFound from './NotFound.svelte';
  import StatusPage from './StatusPage.svelte';
  import TopBar from './TopBar.svelte';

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

  /** Swaps the address bar to `to`, keeping the query and hash unless `to` brings its own query. */
  function redirect(to: string) {
    history.replaceState(history.state, '', to + (to.includes('?') ? '' : location.search) + location.hash);
  }

  const route = $derived.by(() => {
    if (!index) return undefined;
    // Old `/games/aion-2/raids/…/encounters/…` links (bookmarks, chat) move to the short form.
    const legacy = legacyRedirect(location.pathname, index);
    if (legacy) redirect(legacy);
    const r = parseRoute(location.pathname, index);
    if (!r.valid || r.encounter) return r;
    // A bare raid URL opens the raid's first encounter; a bare type URL shows the library filtered to it.
    if (r.raid) redirect(raidEntryPath(r.raid));
    else if (r.type && r.game) redirect(typePath(r.game, r.type));
    else return r;
    return parseRoute(location.pathname, index);
  });

  // Each game has its own subdomain, so home is always the site root.
  const home = gamePath();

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
