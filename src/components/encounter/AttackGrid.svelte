<script lang="ts">
  import type { Attack } from '../../types';
  import type { Media } from '../../lib/AnimationStates.svelte';
  import AnchorLink from '../ui/AnchorLink.svelte';
  import DiagramFigure from './DiagramFigure.svelte';

  let { attacks, onenlarge }: { attacks: Attack[]; onenlarge: (media: Media) => void } = $props();
</script>

<section id="attacks" class="fight-group">
  <h2>Basic attacks</h2>
  <p class="group-intro">The boss's regular attacks. Attacks marked with an HP percentage join the rotation from that point on.</p>
  <div class="attack-grid">
    {#each attacks as a (a.id)}
      <article id="attack-{a.id}" class="attack-card">
        {#each a.diagrams ?? [] as d}<DiagramFigure diagram={d} {onenlarge}/>{/each}
        <div class="attack-body">
          {#if a.target || a.unlocksAt !== undefined}
            <div class="attack-meta">
              {#if a.target}<span class="pill">Targets {a.target}</span>{/if}
              {#if a.unlocksAt !== undefined}<span class="pill unlock">From {a.unlocksAt}% HP</span>{/if}
            </div>
          {/if}
          <h3>{a.name}<AnchorLink id="attack-{a.id}" label={a.name}/></h3>
          <p>{a.description}</p>
        </div>
      </article>
    {/each}
  </div>
</section>

<style>
  .attack-grid {
    display: grid;
    grid-template-columns: repeat(2,minmax(0,1fr));
    gap: 16px;
  }
  .attack-card {
    border: 1px solid var(--line);
    border-radius: 7px;
    background: var(--panel);
    overflow: hidden;
    scroll-margin-top: 25px;
  }
  .attack-body {
    padding: 18px 20px 20px;
  }
  .attack-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
  }
  .attack-meta .pill {
    font-size: .6875rem;
    padding: 3px 8px;
  }
  .pill.unlock {
    border-color: #7a4a46;
    color: #e9a49c;
  }
  @media (max-width: 760px) {
    .attack-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
