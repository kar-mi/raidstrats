<script lang="ts">
  import type { Attack, Game } from '../../types';
  import { attackAnchor } from '../../lib/StrategyView';
  import AnchorLink from '../ui/AnchorLink.svelte';
  import DiagramFigure from './DiagramFigure.svelte';
  import MechanicTags from './MechanicTags.svelte';
  import VariantNotes from './VariantNotes.svelte';

  let { attacks, game }: { attacks: Attack[]; game: Game } = $props();
</script>

<section id="attacks" class="fight-group">
  <h2>Basic attacks</h2>
  <p class="group-intro">The boss's regular attacks. Attacks marked with an HP percentage join the rotation from that point on.</p>
  <div class="attack-grid">
    {#each attacks as a (a.id)}
      <article id={attackAnchor(a.id)} class="attack-card">
        {#each a.diagrams ?? [] as d}<DiagramFigure diagram={d}/>{/each}
        <div class="attack-body">
          {#if a.target || a.unlocksAt !== undefined || a.phase !== undefined || a.tags?.length}
            <div class="attack-meta">
              {#if a.target}<span class="pill">Targets {a.target}</span>{/if}
              {#if a.phase !== undefined}<span class="pill unlock">Phase {a.phase}</span>{/if}
              {#if a.unlocksAt !== undefined}<span class="pill unlock">From {a.unlocksAt}% HP</span>{/if}
              <MechanicTags {game} tags={a.tags}/>
            </div>
          {/if}
          <h3>{a.name}<AnchorLink id={attackAnchor(a.id)} label={a.name}/></h3>
          <p>{a.description}</p>
          <VariantNotes {game} variants={a.variants}/>
        </div>
      </article>
    {/each}
  </div>
</section>

<style>
  .attack-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill,minmax(min(340px,100%),1fr));
    gap: 16px;
  }
  .attack-card {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    scroll-margin-top: 24px;
  }
  .attack-body {
    padding: 12px 16px 16px;
  }
  .attack-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }
  .pill.unlock {
    border-color: color-mix(in srgb, var(--danger-fg) 50%, transparent);
    color: var(--danger-fg);
  }
</style>
