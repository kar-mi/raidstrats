<script lang="ts">
  import type { Catalog } from '../types';
  import { gameIdFromPath, gamePath, parseRoute } from '../lib/routes';
  import Glyph from './Glyph.svelte';
  import GameLanding from './GameLanding.svelte';
  import Library from './Library.svelte';
  import RaidPage from './RaidPage.svelte';
  import EncounterPage from './EncounterPage.svelte';
  import NotFound from './NotFound.svelte';

  let catalog = $state.raw<Catalog>();
  let error = $state('');
  let retry = $state(0);

  $effect(() => {
    retry; // re-run when the user asks to try again
    const controller = new AbortController();
    error = '';
    fetch('/api/library', { signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error('The library could not be loaded.'); return r.json(); })
      .then(c => { catalog = c; })
      .catch(e => { if (e.name !== 'AbortError') error = e.message; });
    return () => controller.abort();
  });

  const route = $derived(catalog ? parseRoute(location.pathname, catalog) : undefined);

  // Inside a game, every "home" link stays within that game; other games are never linked from it.
  const pathGameId = gameIdFromPath(location.pathname);
  const home = $derived(route?.game ? gamePath(route.game.id) : pathGameId && !catalog ? gamePath(pathGameId) : '/');

  $effect(() => {
    if (!route) return;
    const { valid, encounter, raid, game } = route;
    document.title = `${valid ? encounter?.name ?? raid?.name ?? game?.name ?? 'Choose your game' : 'Page not found'} · RaidStrats`;
  });
</script>

<a class="skip-link" href="#main">Skip to content</a>
<header class="topbar">
  <a class="brand" href={home} aria-label={route?.game ? `RaidStrats ${route.game.name} home` : 'RaidStrats home'}>
    <span class="brand-mark"><Glyph name="logo" size={29}/></span><span>raid<span class="brand-light">strats</span></span>
    {#if route?.game}<span class="brand-sep" aria-hidden="true">—</span><span class="brand-game">{route.game.name}</span>{/if}
  </a>
  <span class="top-note">A little preparation. A better pull.</span>
</header>

{#if !catalog || !route}
  <main id="main" class="status-page">
    {#if error}
      <h1>Unable to load the library</h1>
      <p>{error}</p>
      <button class="button" onclick={() => retry++}>Try again</button>
    {:else}
      <p role="status">Loading the raid library…</p>
    {/if}
  </main>
{:else if !route.valid}
  <NotFound {catalog} game={route.game} raid={route.raid}/>
{:else if route.encounter && route.raid}
  {#key route.encounter.id}
    <EncounterPage raid={route.raid} encounter={route.encounter} {catalog}/>
  {/key}
{:else if route.raid}
  <RaidPage raid={route.raid} {catalog}/>
{:else if route.game}
  <Library {catalog} game={route.game}/>
{:else}
  <GameLanding {catalog}/>
{/if}

<footer><a class="footer-brand" href={home}>raidstrats</a><span>Built for the next pull.</span><span class="footer-right">Community knowledge. Clear execution.</span></footer>
