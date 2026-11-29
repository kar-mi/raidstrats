<script lang="ts">
  import type { Strategy } from '../../types';
  import type { Media } from '../../lib/AnimationStates.svelte';
  import Glyph from '../ui/Glyph.svelte';
  import DiagramFigure from './DiagramFigure.svelte';

  let { strategy, onenlarge }: { strategy: Strategy; onenlarge: (media: Media) => void } = $props();
</script>

<section id="overview" class="overview">
  <h2>At a glance</h2>
  <p>{strategy.overview}</p>
  {#if strategy.reminders.length > 0}
    <div class="reminders">
      <h3>Tips</h3>
      <ul>{#each strategy.reminders as r}<li><Glyph name="check" size={17}/>{r}</li>{/each}</ul>
    </div>
  {/if}
  {#each strategy.diagrams ?? [] as d}<DiagramFigure diagram={d} {onenlarge}/>{/each}
</section>

<style>
  .overview {
    padding-top: 32px;
  }
  .reminders {
    margin-top: 24px;
    padding: 22px 24px;
    border: 1px solid #2d4941;
    border-left: 3px solid #83d6bd;
    border-radius: 5px;
    background: #15241f60;
  }
  @media (max-width: 760px) {
    .reminders {
      padding: 20px;
    }
  }
</style>
