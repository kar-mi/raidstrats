<script lang="ts">
  import { untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import type { MechanicAnimation, Point } from '../types';
  import { resolveFrames, resolveChoices, cellCenter, GRID_HALF, type Frame } from '../lib/animation';

  let { animation, startKey, paused = false, large = false, currentKey = $bindable(), choices = $bindable() }: { animation: MechanicAnimation; startKey?: string; paused?: boolean; large?: boolean; currentKey?: string; choices?: Record<string, string> } = $props();

  const uid = Math.random().toString(36).slice(2, 8);
  const selected = $derived(resolveChoices(animation, choices ?? {}));
  const frames: Frame[] = $derived(resolveFrames(animation, selected));
  const mainFrames = $derived(frames.filter(f => f.main));

  const FADE = 300, FLASH = 450, CAST_SCALE = 0.3, CAST_MAX = 1500, ARROW_LEAD = 900, ARROW_REST = 0.4, RING_MS = 2200;
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = { tank: '#8babed', healer: '#6edac0', dps: '#d2b77b' };

  let idx = $state(untrack(() => Math.max(0, resolveFrames(animation, choices ?? {}).findIndex(f => f.key === startKey))));
  let playing = $state(false);
  let t = $state(untrack(() => (reduced || startKey ? 1e9 : 0)));
  let from = $state.raw<Record<string, { x: number; y: number }>>({});
  const frame = $derived(frames[idx]);
  const prevMain = $derived(mainFrames[frame.stopIndex - 1]);

  const titleOf = (f: Frame) => `${f.key}. ${animation.stops[f.stopIndex].label}`;
  const captionTitle = $derived(titleOf(frame));
  const captionKey = $derived(`${frame.key}|${frame.caption}`);
  /** Every caption across all frames and option combinations, used to size the caption box. */
  const allCaptions = $derived.by(() => {
    let combos: Record<string, string>[] = [{}];
    for (const o of animation.options ?? []) combos = combos.flatMap(c => o.choices.map(ch => ({ ...c, [o.id]: ch.id })));
    const seen = new Map<string, { title: string; text: string }>();
    for (const c of combos) for (const f of resolveFrames(animation, c)) seen.set(`${f.key}|${f.caption}`, { title: titleOf(f), text: f.caption });
    return [...seen.values()];
  });

  const cast = $derived(Math.min(CAST_MAX, Math.max(0, ...frame.effects.map(e => (e.kind === 'line' ? (e.castMs ?? 5000) * CAST_SCALE : 0)))));
  const hasLine = $derived(frame.effects.some(e => e.kind === 'line'));
  /** Steps with arrows show them first, so the viewer sees where everyone is going before they move. */
  const hasArrow = $derived(frame.effects.some(e => e.kind === 'arrow'));
  const lead = $derived(reduced || !hasArrow ? 0 : ARROW_LEAD);
  const arrive = $derived(reduced ? 0 : lead + frame.moveMs);
  /** Arrows fade in during the lead, stay while actors move, then dim once they arrive. */
  const arrowAlpha = $derived(reduced ? 1 : t < arrive ? Math.min(1, t / FADE) : Math.max(ARROW_REST, 1 - ((1 - ARROW_REST) * (t - arrive)) / FADE));
  const ringMs = $derived(reduced ? 0 : Math.max(0, ...frame.effects.map(e => (e.kind === 'ring' ? e.durMs ?? RING_MS : 0))));
  const animEnd = $derived(arrive + Math.max(hasLine ? FADE + cast + FLASH : FADE, ringMs ? ringMs + FADE : 0));
  /** Ring radius and opacity: it expands once after actors arrive, then rests as a dimmed snapshot half-way out so a paused step still shows it. */
  function ringState(r: number, durMs = RING_MS): { radius: number; alpha: number } {
    const u = reduced ? 1 : (t - arrive) / durMs;
    if (u < 0) return { radius: 0, alpha: 0 };
    if (u < 1) return { radius: r * ease(u), alpha: u < 0.8 ? 1 : 1 - (u - 0.8) / 0.2 };
    return { radius: r * 0.5, alpha: Math.min(0.85, ((t - arrive - durMs) / FADE) * 0.85) };
  }
  const holdEnd = $derived(animEnd + frame.holdMs);
  const lineDone = $derived(!hasLine || t >= arrive + FADE + cast);
  const sinceDone = $derived(t - (arrive + FADE + cast));
  const effectAlpha = $derived(Math.max(0, Math.min(1, (t - arrive) / FADE)));
  const puddleAlpha = $derived(hasLine ? Math.max(0, Math.min(1, sinceDone / FADE)) : effectAlpha);

  const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
  const pos = $derived.by(() => {
    const move = arrive - lead;
    const u = move <= 0 ? 1 : ease(Math.max(0, Math.min(1, (t - lead) / move)));
    const out: Record<string, Point> = {};
    for (const id in frame.actors) { const a = frame.actors[id], f = from[id] ?? a; out[id] = { x: f.x + (a.x - f.x) * u, y: f.y + (a.y - f.y) * u }; }
    return out;
  });

  function goto(i: number, keepPlaying = false) {
    if (i < 0 || i >= frames.length) return;
    const snapshot: Record<string, Point> = {};
    for (const id in pos) snapshot[id] = { ...pos[id] };
    from = snapshot; idx = i; t = reduced ? 1e9 : 0; if (!keepPlaying) playing = false;
  }
  const mainIndex = (stop: number) => { const f = mainFrames[stop]; return f ? frames.indexOf(f) : -1; };
  const step = (d: number) => { const i = mainIndex(frame.stopIndex + d); if (i >= 0) goto(i); };
  /** Switches an option in place: same stop, and actors glide to where the new choice puts them. */
  function choose(option: string, choice: string) {
    if (selected[option] === choice) return;
    const snapshot: Record<string, Point> = {};
    for (const id in pos) snapshot[id] = { ...pos[id] };
    from = snapshot; choices = { ...selected, [option]: choice }; t = reduced ? 1e9 : 0;
  }
  function restart(play = false) { from = {}; idx = 0; t = reduced ? 1e9 : 0; playing = play; }
  function toggle() {
    if (playing) { playing = false; return; }
    if (frame.stopIndex === mainFrames.length - 1 && t >= animEnd) restart(true); else playing = true;
  }

  $effect(() => { currentKey = frame.key; });
  $effect(() => { if (paused) playing = false; });
  $effect(() => {
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, now - last); last = now;
      if (t < animEnd || (playing && t < holdEnd)) t += dt;
      else if (playing) { const i = mainIndex(frame.stopIndex + 1); if (i >= 0) goto(i, true); else playing = false; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  function keydown(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else return;
    e.preventDefault();
  }

  const at = (p: Point | string): Point => (typeof p === 'string' ? pos[p] ?? { x: 0, y: 0 } : p);
  /** End of a line: the target point, or the arena edge when extended. */
  function lineEnd(a: Point, b: Point, extend?: boolean): Point {
    if (!extend) return b;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    const k = a.x * ux + a.y * uy, s = -k + Math.sqrt(Math.max(0, k * k + 100 * 100 - (a.x * a.x + a.y * a.y)));
    return { x: a.x + ux * s, y: a.y + uy * s };
  }
  const grid = $derived(animation.grid);
  const cell = $derived(grid ? (GRID_HALF * 2) / grid : 0);
  /** Corners of a band of the given width running from a to b. */
  function bandPoints(a: Point, b: Point, w = 40): string {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = (-dy / len) * (w / 2), ny = (dx / len) * (w / 2);
    return [[a.x + nx, a.y + ny], [b.x + nx, b.y + ny], [b.x - nx, b.y - ny], [a.x - nx, a.y - ny]].map(p => p.join(',')).join(' ');
  }
  /** A predator shows as dead once the line that kills it has landed. */
  const shownDead = (id: string) => frame.actors[id].dead && (!!prevMain?.actors[id]?.dead || lineDone);
</script>

<div class="anim" class:anim-large={large}>
  <svg viewBox="-120 -120 240 240" role="img" aria-label="{animation.title}: top-down view of the arena. {frame.caption}">
    <defs>
      <pattern id="grid-{uid}" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0v16" fill="none" stroke="#283440" stroke-width=".3"/></pattern>
      <marker id="head-{uid}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 8 4 0 8Z" fill="#e8eef2"/></marker>
    </defs>
    <rect x="-120" y="-120" width="240" height="240" fill="#101820"/>
    <rect x="-120" y="-120" width="240" height="240" fill="url(#grid-{uid})"/>
    {#if grid}
      <rect x={-GRID_HALF} y={-GRID_HALF} width={GRID_HALF * 2} height={GRID_HALF * 2} fill="#141f28"/>
      {#each frame.effects as e}
        {#if e.kind === 'tiles'}
          {#each e.cells as c}
            {@const p = cellCenter(c, grid)}
            {#if p && e.tone === 'miss'}<rect x={p.x - cell / 2 + 1} y={p.y - cell / 2 + 1} width={cell - 2} height={cell - 2} fill="#b5413d" fill-opacity=".55"/>
            {:else if p && e.tone === 'safe'}<rect x={p.x - cell / 2 + 1} y={p.y - cell / 2 + 1} width={cell - 2} height={cell - 2} fill="#3f6bd6" fill-opacity={0.75 * effectAlpha} stroke="#9db8ff" stroke-opacity={effectAlpha} stroke-width="1"/>{/if}
          {/each}
        {/if}
      {/each}
      <g fill="none" stroke="#455966" stroke-width=".5">
        {#each Array.from({ length: grid - 1 }, (_, i) => -GRID_HALF + cell * (i + 1)) as v}<path d="M{v} {-GRID_HALF}V{GRID_HALF}M{-GRID_HALF} {v}H{GRID_HALF}"/>{/each}
        <rect x={-GRID_HALF} y={-GRID_HALF} width={GRID_HALF * 2} height={GRID_HALF * 2} stroke="#c0453f" stroke-width="1.2"/>
      </g>
      <g font-family="system-ui,sans-serif" text-anchor="middle" fill="#a6b9c2" font-size="8" aria-hidden="true"><text y="-111">N</text><text x="113" y="3">E</text><text y="118">S</text><text x="-113" y="3">W</text></g>
    {:else}
      <g fill="none" stroke="#455966" stroke-width=".8"><circle r="100" fill="#141f28"/><path d="M0-100V100M-100 0H100" stroke="#2a3b47"/></g>
      <g font-family="system-ui,sans-serif" text-anchor="middle" fill="#a6b9c2" font-size="8" aria-hidden="true"><text y="-105">N</text><text x="108" y="3">E</text><text y="112">S</text><text x="-108" y="3">W</text></g>
    {/if}

    {#if grid}
      {#each frame.effects as e}
        {#if e.kind === 'tiles' && e.tone === 'bait'}
          {#each e.cells as c}
            {@const p = cellCenter(c, grid)}
            {#if p}<circle cx={p.x} cy={p.y} r={cell * 0.42} fill="#f2c94c" fill-opacity={0.28 * effectAlpha} stroke="#f2c94c" stroke-opacity={0.9 * effectAlpha} stroke-width=".9"/>{/if}
          {/each}
        {/if}
      {/each}
    {/if}
    {#each frame.effects as e}
      {#if e.kind === 'ring'}
        {@const rs = ringState(e.r, e.durMs)}
        {#if rs.alpha > 0}<circle cx={e.at.x} cy={e.at.y} r={rs.radius} fill="none" stroke="#e0524d" stroke-width="4" stroke-opacity={0.75 * rs.alpha}/><circle cx={e.at.x} cy={e.at.y} r={rs.radius} fill="none" stroke="#ffb4ac" stroke-width="1" stroke-opacity={rs.alpha}/>{/if}
      {:else if e.kind === 'band'}
        <polygon points={bandPoints(e.from, e.to, e.width)} fill="#f2c94c" fill-opacity={0.32 * effectAlpha} stroke="#f2c94c" stroke-opacity={0.6 * effectAlpha} stroke-width=".6"/>
      {:else if e.kind === 'orb'}
        {@const p = at(e.at)}
        <circle cx={p.x} cy={p.y} r="7.5" fill="#3f6bd6" fill-opacity=".85" stroke="#9db8ff" stroke-width=".8"/>
      {:else if e.kind === 'puddle'}
        {@const p = at(e.at)}
        <circle cx={p.x} cy={p.y} r={e.r ?? 12} fill="#e0524d" fill-opacity={0.35 * puddleAlpha} stroke="#ff8a80" stroke-opacity={puddleAlpha} stroke-width=".8"/>
      {:else if e.kind === 'arrow'}
        {@const a = at(e.from)}{@const b = at(e.to)}
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#e8eef2" stroke-width="1.2" stroke-dasharray="3 3" marker-end="url(#head-{uid})" opacity={arrowAlpha * 0.9}/>
      {/if}
    {/each}
    {#each frame.effects as e}
      {#if e.kind === 'line'}
        {@const a = at(e.from)}{@const end = lineEnd(a, at(e.to), e.extend)}{@const prog = reduced ? 1 : Math.max(0, Math.min(1, (t - arrive - FADE) / (cast || 1)))}
        <line x1={a.x} y1={a.y} x2={end.x} y2={end.y} stroke="#e0524d" stroke-width="10" stroke-opacity={0.18 * effectAlpha * (lineDone && sinceDone > FLASH ? 0 : 1)}/>
        <line x1={a.x} y1={a.y} x2={a.x + (end.x - a.x) * prog} y2={a.y + (end.y - a.y) * prog} stroke="#e0524d" stroke-width="10" stroke-opacity={0.6 * effectAlpha * (lineDone ? 0 : 1)}/>
        {#if lineDone}<line x1={a.x} y1={a.y} x2={end.x} y2={end.y} stroke={e.result === 'miss' ? '#ffb4ac' : '#fff3e0'} stroke-width="10" stroke-opacity={Math.max(0, 1 - sinceDone / FLASH) * 0.9}/>{/if}
      {/if}
    {/each}

    {#each animation.actors as a (a.id)}
      {@const s = frame.actors[a.id]}
      {@const p = pos[a.id]}
      {#if !s.hidden}
        <g transform="translate({p.x} {p.y})" font-family="system-ui,sans-serif" text-anchor="middle">
          {#if a.kind === 'boss'}
            <circle r="14" fill="#26343d" stroke="#5b7078" stroke-width="1"/><text y="2.5" font-size="7" fill="#b7c6cb">{a.label}</text>
          {:else if a.kind === 'add'}
            {#if shownDead(a.id)}
              <circle r="7" fill="#3a444c" stroke="#5b6872" stroke-width=".8"/><path d="m-3.5-3.5 7 7m0-7-7 7" stroke="#9aa8b2" stroke-width="1.4" stroke-linecap="round"/>
            {:else}
              <circle r="7" fill="#b5413d" stroke="#ff8a80" stroke-width=".8"/><text y="2" font-size="5.5" fill="#fff3f0" font-weight="700">{a.label}</text>
            {/if}
          {:else}
            <circle r="6.5" fill={colors[a.role ?? 'dps']} stroke="#101820" stroke-width=".8"/><text y="2.2" font-size="5.5" font-weight="700" fill="#10181e">{a.label}</text>
            {#if s.marker === 'eye'}
              <g transform="translate(0 -13)"><circle r="5.5" fill="#101820" stroke="#e0524d" stroke-width=".8"/><path d="M-4 0Q0-3.8 4 0Q0 3.8-4 0Z" fill="#fff"/><circle r="1.6" fill="#e0524d"/></g>
            {/if}
          {/if}
        </g>
      {/if}
    {/each}
  </svg>

  <div class="anim-caption">
    <!-- Every caption the animation can show sits invisibly in the same grid cell, so the box keeps the tallest one's height and nothing below it jumps. -->
    {#each allCaptions as c}<p class="anim-caption-sizer" aria-hidden="true"><strong>{c.title}</strong> {c.text}</p>{/each}
    {#key captionKey}
      <p class="anim-caption-text" aria-hidden="true" in:fade={{ duration: reduced ? 0 : 260, delay: reduced ? 0 : 90 }} out:fade={{ duration: reduced ? 0 : 160 }}><strong>{captionTitle}</strong> {frame.caption}</p>
    {/key}
    <p class="sr-only" aria-live="polite">{captionTitle} {frame.caption}</p>
  </div>

  {#if animation.options?.length}
    <div class="anim-options" role="group" aria-label="{animation.title} options">
      {#each animation.options as o (o.id)}
        <div class="anim-option" role="radiogroup" aria-label={o.label}>
          <span class="anim-option-label">{o.label}</span>
          {#each o.choices as c (c.id)}
            <button type="button" role="radio" aria-checked={selected[o.id] === c.id} class="anim-sub" class:current={selected[o.id] === c.id} onclick={() => choose(o.id, c.id)}>{c.label}</button>
          {/each}
        </div>
      {/each}
    </div>
  {/if}

  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="anim-controls" role="toolbar" tabindex="-1" aria-label="{animation.title} controls" onkeydown={keydown}>
    <div class="anim-buttons">
      <button type="button" onclick={toggle} aria-label={playing ? 'Pause' : 'Play'}>{#if playing}<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>{:else}<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="m8 5 11 7-11 7z"/></svg>{/if}</button>
      <button type="button" onclick={() => step(-1)} disabled={frame.stopIndex === 0} aria-label="Previous stop"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
      <button type="button" onclick={() => step(1)} disabled={frame.stopIndex === mainFrames.length - 1} aria-label="Next stop"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
      <button type="button" onclick={() => restart()} aria-label="Restart"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/></svg></button>
    </div>
    <ol class="anim-stops">
      {#each animation.stops as stop, si (stop.id)}
        <li>
          <button type="button" class="anim-chip" class:current={frame.stopIndex === si} aria-current={frame.stopIndex === si ? 'step' : undefined} aria-label="Stop {stop.id}: {stop.label}" onclick={() => goto(mainIndex(si))}>{stop.id}</button>
          {#if stop.variants}
            <span class="anim-variants">
              {#each stop.variants as v (v.id)}
                <button type="button" class="anim-sub" class:current={frame.key === stop.id + v.id} aria-label="Stop {stop.id}, {v.label}" onclick={() => goto(frames.findIndex(f => f.key === stop.id + v.id))}>{v.id} {v.label}</button>
              {/each}
            </span>
          {/if}
        </li>
      {/each}
    </ol>
  </div>
</div>
