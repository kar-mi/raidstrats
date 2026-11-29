<script lang="ts">
  import type { Strategy } from '../../types';
  import Glyph from '../ui/Glyph.svelte';
  import VideoCard from './VideoCard.svelte';

  let { strategy, sample }: { strategy: Strategy; sample: boolean } = $props();
  const empty = $derived(!strategy.videos?.length && !strategy.boards?.length);
</script>

<section class="resources" id="resources">
  <h2>Videos & resources</h2>
  {#if empty}
    <div class="resource-empty">
      <Glyph name="play" size={25}/>
      <div>
        <h3>No references added yet</h3>
        <p>{sample ? 'Real video walkthroughs and planner links will accompany the finished guide.' : 'This strategy currently has no video or external board references.'}</p>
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
    border-top: 1px solid var(--line);
    margin-top: 35px;
    padding-top: 30px;
  }
  .resource-empty {
    display: flex;
    gap: 20px;
    align-items: center;
    border: 1px dashed #34434e;
    padding: 25px;
    border-radius: 6px;
    color: #748d9e;
  }
  .videos {
    display: grid;
    gap: 18px;
  }
  .board-link {
    display: flex;
    align-items: center;
    gap: 15px;
    border: 1px solid var(--line);
    padding: 20px;
    border-radius: 6px;
    margin-top: 16px;
  }
  @media (max-width: 760px) {
    .resource-empty {
      padding: 20px;
      align-items: start;
    }
  }
</style>
