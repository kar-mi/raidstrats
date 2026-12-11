<script lang="ts">
  import type { Strategy } from '../../types';
  import Glyph from '../ui/Glyph.svelte';
  import VideoCard from './VideoCard.svelte';

  let { strategy }: { strategy: Strategy } = $props();
  const empty = $derived(!strategy.videos?.length && !strategy.boards?.length);
</script>

<section class="resources" id="resources">
  <h2>Videos & resources</h2>
  {#if empty}
    <div class="resource-empty">
      <Glyph name="play" size={25}/>
      <div>
        <h3>No references added yet</h3>
        <p>This strategy currently has no video or external board references.</p>
      </div>
    </div>
  {:else}
    <div class="videos">{#each strategy.videos ?? [] as v}<VideoCard video={v} {strategy}/>{/each}</div>
    {#each strategy.boards ?? [] as b}
      <a class="board-link" href={b.url} target="_blank" rel="noopener noreferrer"><Glyph name="grid"/><span>{b.title}<small>Open external planner</small></span><Glyph name="link" size={17}/></a>
    {/each}
  {/if}
</section>

<style>
  .resources {
    margin-top: 40px;
  }
  /* Blankslate. */
  .resource-empty {
    display: flex;
    gap: 16px;
    align-items: center;
    border: 1px dashed var(--border);
    padding: 20px;
    border-radius: var(--radius);
    color: var(--fg-muted);
  }
  .videos {
    display: grid;
    gap: 16px;
  }
  .board-link {
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px solid var(--border);
    padding: 16px;
    border-radius: var(--radius);
    margin-top: 16px;
    transition: border-color .12s;
  }
  .board-link:hover {
    border-color: var(--fg-subtle);
    color: inherit;
  }
  @media (max-width: 899px) {
    .resource-empty {
      padding: 16px;
      align-items: start;
    }
  }
</style>
