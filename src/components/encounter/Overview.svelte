<script lang="ts">
  import type { Strategy } from '../../types';
  import Glyph from '../ui/Glyph.svelte';
  import DiagramFigure from './DiagramFigure.svelte';

  let { strategy }: { strategy: Strategy } = $props();
</script>

<section id="overview" class="overview">
  <h2>Overview</h2>
  <p>{strategy.overview}</p>
  {#if strategy.reminders.length > 0}
    <div class="reminders">
      <h3>Tips</h3>
      <ul>{#each strategy.reminders as r}<li><Glyph name="check" size={17}/>{r}</li>{/each}</ul>
    </div>
  {/if}
  {#each strategy.diagrams ?? [] as d}<DiagramFigure diagram={d}/>{/each}
</section>

<style>
  .overview {
    padding-top: 32px;
  }
  .reminders {
    margin-top: 24px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    max-width: var(--measure);
  }
</style>
