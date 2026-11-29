<script lang="ts">
  import type { Catalog, Diagram, Encounter, MechanicAnimation as Anim, Phase, Raid, Strategy } from '../types';
  import { encounterPath, pad, raidPath } from '../lib/routes';
  import { resolveTags, tagNames } from '../lib/tags';
  import Glyph from './Glyph.svelte';
  import MechanicAnimation from './MechanicAnimation.svelte';
  import HpBar from './HpBar.svelte';
  import SampleNotice from './SampleNotice.svelte';
  import Select from './Select.svelte';
  import VideoCard from './VideoCard.svelte';

  // App re-mounts this component (via {#key}) whenever the encounter changes.
  let { raid, encounter, catalog }: { raid: Raid; encounter: Encounter; catalog: Catalog } = $props();

  const resolveStrategy = (): Strategy => encounter.strategies.find(s => s.id === new URLSearchParams(location.search).get('strategy')) ?? encounter.strategies[0];
  let strategy = $state.raw(resolveStrategy());
  let dialogImage = $state.raw<Diagram>();
  let dialogAnim = $state.raw<{ animation: Anim; startKey?: string }>();
  let animKeys = $state<Record<string, string | undefined>>({});
  let animChoices = $state<Record<string, Record<string, string> | undefined>>({});
  let dialog: HTMLDialogElement;

  $effect(() => {
    const pop = () => { strategy = resolveStrategy(); };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  });

  $effect(() => {
    strategy; // re-run after switching strategy so #phase-… deep links still land
    if (location.hash) requestAnimationFrame(() => { try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch {} });
  });

  $effect(() => {
    if (!dialogImage && !dialogAnim) return;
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
  // Strategies with attacks, HP timings or repeating mechanics use the fight layout:
  // basic attacks, then repeating mechanics, then the HP timeline. Others keep numbered phases.
  const attacks = $derived(strategy.attacks ?? []);
  const fightLayout = $derived(attacks.length > 0 || strategy.phases.some(p => p.hp || p.repeats));
  const repeating = $derived(strategy.phases.filter(p => p.repeats));
  const timeline = $derived(strategy.phases.filter(p => !p.repeats));
  /** Attacks that join the rotation at this timeline entry's trigger point. */
  const unlockedAt = (p: Phase) => { const w = p.hp?.length === 1 ? p.hp[0] : undefined; return w && w.to === undefined ? attacks.filter(a => a.unlocksAt === w.from) : []; };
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

{#snippet phaseBody(p: Phase)}
  <p class="phase-summary">{p.summary}</p>
  <ol class="steps">{#each p.steps as step}<li>{step}</li>{/each}</ol>
  {#if p.roleNotes}
    <div class="role-notes">{#each p.roleNotes as n}<div><span>{n.role}</span><p>{n.text}</p></div>{/each}</div>
  {/if}
  {#each p.animations ?? [] as a (a.id)}
    <figure class="diagram anim-figure">
      <MechanicAnimation animation={a} paused={!!dialogAnim} bind:currentKey={animKeys[a.id]} bind:choices={animChoices[a.id]}/>
      <figcaption>{a.caption}<button class="anim-enlarge" onclick={() => (dialogAnim = { animation: a, startKey: animKeys[a.id] })} aria-label="Enlarge animation: {a.title}"><Glyph name="expand" size={16}/>Enlarge</button></figcaption>
    </figure>
  {/each}
  {@render images(p.diagrams)}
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
          {#if fightLayout}
            {#if attacks.length}<a href="#attacks">Basic attacks</a>{/if}
            {#if repeating.length}<a href="#repeating">Repeating mechanics</a>{/if}
            {#if timeline.length}<a href="#timeline">Fight timeline</a>{/if}
          {:else}
            {#each strategy.phases as p (p.id)}<a href="#phase-{p.id}">{p.title}</a>{/each}
          {/if}
          <a href="#resources">Videos & resources</a>
        </nav>
      </div>
    </aside>

    <article class="guide-content">
      <div class="eyebrow">ENCOUNTER GUIDE <span class="eyebrow-divider">/</span> {raidType ?? raid.difficulty ?? 'Raid'}</div>
      <h1>{encounter.name}</h1>
      <p class="encounter-subtitle">{encounter.subtitle}</p>
      <div class="strategy-bar">
        {#if encounter.strategies.length > 1}
          <div class="strategy-picker"><span aria-hidden="true">Strategy</span><Select label="Strategy" value={strategy.id} options={encounter.strategies.map(s => ({ value: s.id, label: label(s) }))} onchange={selectStrategy}/></div>
        {:else}
          <span class="strategy-name"><Glyph name="book" size={17}/>{label(strategy)}</span>
        {/if}
        <span>Updated <time datetime={strategy.updated}>{updated}</time></span>
      </div>
      {#if raid.sample}<SampleNotice/>{/if}

      <section id="overview" class="overview">
        <h2>At a glance</h2>
        <p>{strategy.overview}</p>
        {#if strategy.reminders.length > 0}
          <div class="reminders"><h3>Tips</h3><ul>
            {#each strategy.reminders as r}<li><Glyph name="check" size={17}/>{r}</li>{/each}
          </ul></div>
        {/if}
        {@render images(strategy.diagrams)}
      </section>

      {#if fightLayout}
        {#if attacks.length}
          <section id="attacks" class="fight-group">
            <h2>Basic attacks</h2>
            <p class="group-intro">The boss's regular attacks. Attacks marked with an HP percentage join the rotation from that point on.</p>
            <div class="attack-grid">
              {#each attacks as a (a.id)}
                <article id="attack-{a.id}" class="attack-card">
                  {@render images(a.diagrams)}
                  <div class="attack-body">
                    {#if a.target || a.unlocksAt !== undefined}
                      <div class="attack-meta">
                        {#if a.target}<span class="pill">Targets {a.target}</span>{/if}
                        {#if a.unlocksAt !== undefined}<span class="pill unlock">From {a.unlocksAt}% HP</span>{/if}
                      </div>
                    {/if}
                    <h3>{a.name}</h3>
                    <p>{a.description}</p>
                  </div>
                </article>
              {/each}
            </div>
          </section>
        {/if}

        {#if repeating.length}
          <section id="repeating" class="fight-group">
            <h2>Repeating mechanics</h2>
            <p class="group-intro">These come back during the fight, and can overlap with the timeline below.</p>
            {#each repeating as p (p.id)}
              <section id="phase-{p.id}" class="mechanic">
                <div class="mechanic-heading"><h3>{p.title}</h3>{#if p.hp}<HpBar windows={p.hp} approx={p.hpApprox}/>{/if}</div>
                {@render phaseBody(p)}
              </section>
            {/each}
          </section>
        {/if}

        {#if timeline.length}
          <section id="timeline" class="fight-group">
            <h2>Fight timeline</h2>
            <ol class="timeline">
              {#each timeline as p, i (p.id)}
                <li id="phase-{p.id}" class="timeline-entry">
                  <div class="timeline-marker">{#if p.hp}<HpBar windows={p.hp} approx={p.hpApprox}/>{:else}<span class="phase-number">{pad(i + 1)}</span>{/if}</div>
                  <div class="timeline-body">
                    <h3>{p.title}</h3>
                    {@render phaseBody(p)}
                    {#if unlockedAt(p).length}
                      <p class="unlocks"><Glyph name="check" size={16}/><span>New attacks from here: {#each unlockedAt(p) as a, ai (a.id)}{ai ? ', ' : ''}<a href="#attack-{a.id}">{a.name}</a>{/each}</span></p>
                    {/if}
                  </div>
                </li>
              {/each}
            </ol>
          </section>
        {/if}
      {:else}
        <div class="phases">
          {#each strategy.phases as p, i (p.id)}
            <section id="phase-{p.id}" class="phase">
              <div class="phase-heading"><span class="phase-number">{pad(i + 1)}</span><div><span class="eyebrow">PHASE {i + 1}</span><h2>{p.title}</h2></div></div>
              {@render phaseBody(p)}
            </section>
          {/each}
        </div>
      {/if}

      <section class="resources" id="resources">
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
  <dialog bind:this={dialog} class="image-dialog" aria-label="Enlarged strategy diagram" onclose={() => { dialogImage = undefined; dialogAnim = undefined; }} onclick={e => { if (e.target === e.currentTarget) dialog.close(); }}>
    {#if dialogImage}
      <!-- svelte-ignore a11y_autofocus (focus the close button when the modal opens) -->
      <div class="dialog-toolbar"><span>{dialogImage.caption}</span><button autofocus onclick={() => dialog.close()} aria-label="Close enlarged diagram"><Glyph name="close"/></button></div>
      <img src={dialogImage.src} alt={dialogImage.alt}/>
    {:else if dialogAnim}
      <!-- svelte-ignore a11y_autofocus (focus the close button when the modal opens) -->
      <div class="dialog-toolbar"><span>{dialogAnim.animation.title}</span><button autofocus onclick={() => dialog.close()} aria-label="Close enlarged animation"><Glyph name="close"/></button></div>
      <div class="anim-dialog-body"><MechanicAnimation animation={dialogAnim.animation} startKey={dialogAnim.startKey} bind:choices={animChoices[dialogAnim.animation.id]} large/></div>
    {/if}
  </dialog>
</main>
