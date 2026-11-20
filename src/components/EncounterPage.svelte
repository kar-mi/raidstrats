<script lang="ts">
  import type { Catalog, Diagram, Encounter, Raid, Strategy } from '../types';
  import { encounterPath, pad, raidPath } from '../lib/routes';
  import { resolveTags, tagNames } from '../lib/tags';
  import Glyph from './Glyph.svelte';
  import SampleNotice from './SampleNotice.svelte';
  import VideoCard from './VideoCard.svelte';

  // App re-mounts this component (via {#key}) whenever the encounter changes.
  let { raid, encounter, catalog }: { raid: Raid; encounter: Encounter; catalog: Catalog } = $props();

  const resolveStrategy = (): Strategy => encounter.strategies.find(s => s.id === new URLSearchParams(location.search).get('strategy')) ?? encounter.strategies[0];
  let strategy = $state.raw(resolveStrategy());
  let dialogImage = $state.raw<Diagram>();
  let dialog: HTMLDialogElement;

  $effect(() => {
    const pop = () => { strategy = resolveStrategy(); };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  });

  $effect(() => {
    strategy; // re-run after switching strategy so #phase-â€¦ deep links still land
    if (location.hash) requestAnimationFrame(() => { try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch {} });
  });

  $effect(() => {
    if (!dialogImage) return;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  });

  function selectStrategy(id: string) {
    strategy = encounter.strategies.find(s => s.id === id)!;
    history.pushState(null, '', `${encounterPath(raid, encounter)}?strategy=${id}`);
  }

  const game = $derived(catalog.games.find(g => g.id === raid.gameId)!);
  // The first tag group (e.g. Type) labels the raid in the eyebrow.
  const raidType = $derived(resolveTags(game, raid.tags)[0]?.tag.name);
  const label = (s: Strategy) => [s.name, ...tagNames(game, s.tags)].join(' · ');
  const updated = $derived(new Date(`${strategy.updated}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
</script>

{#snippet images(items?: Diagram[])}
  {#each items ?? [] as d}
    <figure class="diagram">
      <button class="diagram-image" onclick={() => (dialogImage = d)} aria-label="Enlarge diagram: {d.caption}"><img src={d.src} alt={d.alt} loading="lazy"/><span class="expand-icon"><Glyph name="expand" size={18}/></span></button>
      <figcaption>{d.caption}<span>Click to enlarge</span></figcaption>
    </figure>
  {/each}
{/snippet}

<main id="main" class="encounter-page">
  <div class="guide-layout">
    <aside class="guide-sidebar">
      <a class="sidebar-raid" href={raidPath(raid)}><Glyph name="logo" size={23}/>{raid.name}</a>
      <span class="eyebrow">ENCOUNTERS</span>
      <nav aria-label="Encounters">
        {#each raid.encounters as e, i (e.id)}
          <a class={e.id === encounter.id ? 'selected' : ''} aria-current={e.id === encounter.id ? 'page' : undefined} href={encounterPath(raid, e)}><span>{pad(i + 1)}</span>{e.name}</a>
        {/each}
      </nav>
      <div class="phase-nav">
        <span class="eyebrow">IN THIS STRATEGY</span>
        <nav aria-label="On this page">
          <a href="#overview">Overview</a>
          {#each strategy.phases as p (p.id)}<a href="#phase-{p.id}">{p.title}</a>{/each}
          <a href="#resources">Videos & resources</a>
        </nav>
      </div>
      <div class="sidebar-note"><Glyph name="book" size={19}/><p>Read together.<br/>Pull with a plan.</p></div>
    </aside>

    <article class="guide-content">
      <div class="eyebrow">ENCOUNTER GUIDE <span class="eyebrow-divider">/</span> {raidType ?? raid.difficulty ?? 'Raid'}</div>
      <h1>{encounter.name}</h1>
      <p class="encounter-subtitle">{encounter.subtitle}</p>
      <div class="strategy-bar">
        {#if encounter.strategies.length > 1}
          <label>Strategy<select value={strategy.id} onchange={e => selectStrategy(e.currentTarget.value)}>
            {#each encounter.strategies as s (s.id)}<option value={s.id}>{label(s)}</option>{/each}
          </select></label>
        {:else}
          <span class="strategy-name"><Glyph name="book" size={17}/>{label(strategy)}</span>
        {/if}
        <span>Updated <time datetime={strategy.updated}>{updated}</time></span>
      </div>
      {#if raid.sample}<SampleNotice compact/>{/if}

      <section id="overview" class="overview">
        <span class="eyebrow">THE PLAN</span>
        <h2>At a glance</h2>
        <p>{strategy.overview}</p>
        {#if strategy.reminders.length > 0}
          <div class="reminders"><h3>Before the pull</h3><ul>
            {#each strategy.reminders as r}<li><Glyph name="check" size={17}/>{r}</li>{/each}
          </ul></div>
        {/if}
        {@render images(strategy.diagrams)}
      </section>

      <div class="phases">
        {#each strategy.phases as p, i (p.id)}
          <section id="phase-{p.id}" class="phase">
            <div class="phase-heading"><span class="phase-number">{pad(i + 1)}</span><div><span class="eyebrow">PHASE {i + 1}</span><h2>{p.title}</h2></div></div>
            <p>{p.summary}</p>
            <ol class="steps">{#each p.steps as step}<li>{step}</li>{/each}</ol>
            {#if p.roleNotes}
              <div class="role-notes">{#each p.roleNotes as n}<div><span>{n.role}</span><p>{n.text}</p></div>{/each}</div>
            {/if}
            {@render images(p.diagrams)}
          </section>
        {/each}
      </div>

      <section class="resources" id="resources">
        <span class="eyebrow">SEE IT IN ACTION</span>
        <h2>Videos & resources</h2>
        {#if !strategy.videos?.length && !strategy.boards?.length}
          <div class="resource-empty"><Glyph name="play" size={25}/><div><h3>No references added yet</h3><p>{raid.sample ? 'Real video walkthroughs and planner links will accompany the finished guide.' : 'This strategy currently has no video or external board references.'}</p></div></div>
        {:else}
          <div class="videos">{#each strategy.videos ?? [] as v}<VideoCard video={v} {strategy}/>{/each}</div>
          {#each strategy.boards ?? [] as b}
            <a class="board-link" href={b.url} target="_blank" rel="noopener noreferrer"><Glyph name="grid"/><span>{b.title}<small>Open external planner</small></span><Glyph name="link" size={17}/></a>
          {/each}
        {/if}
      </section>
      <a class="back-library" href={raidPath(raid)}>Back to {raid.name}</a>
    </article>
  </div>

  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <dialog bind:this={dialog} class="image-dialog" aria-label="Enlarged strategy diagram" onclose={() => (dialogImage = undefined)} onclick={e => { if (e.target === e.currentTarget) dialog.close(); }}>
    {#if dialogImage}
      <!-- svelte-ignore a11y_autofocus (focus the close button when the modal opens) -->
      <div class="dialog-toolbar"><span>{dialogImage.caption}</span><button autofocus onclick={() => dialog.close()} aria-label="Close enlarged diagram"><Glyph name="close"/></button></div>
      <img src={dialogImage.src} alt={dialogImage.alt}/>
    {/if}
  </dialog>
</main>
