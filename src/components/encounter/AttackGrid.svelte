<script lang="ts">
  import type { Attack } from '../../types';
  import type { Media } from '../../lib/AnimationStates.svelte';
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
          <h3>{a.name}</h3>
          <p>{a.description}</p>
        </div>
      </article>
    {/each}
  </div>
</section>
