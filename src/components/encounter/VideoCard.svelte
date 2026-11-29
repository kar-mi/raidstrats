<script lang="ts">
  import type { Strategy, Video } from '../../types';
  import { youtubeId } from '../../lib/youtube';
  import Glyph from '../ui/Glyph.svelte';

  let { video, strategy }: { video: Video; strategy: Strategy } = $props();
  let playing = $state(false);
  const id = $derived(youtubeId(video.url));
  const phase = $derived(strategy.phases.find(p => p.id === video.phaseId));
</script>

<div class="video-card">
  {#if id}
    {#if playing}
      <iframe title={video.title} src="https://www.youtube-nocookie.com/embed/{id}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>
      <p class="embed-help">If playback is unavailable, use the video link below.</p>
    {:else}
      <button class="video-load" onclick={() => (playing = true)}><Glyph name="play" size={30}/><span>Load YouTube video<small>Connects to YouTube when selected</small></span></button>
    {/if}
  {/if}
  <div class="video-details">
    <a href={video.url} target="_blank" rel="noopener noreferrer">{video.title}<Glyph name="link" size={16}/></a>
    {#if phase}<a class="phase-reference" href="#phase-{phase.id}">{phase.title}</a>{/if}
  </div>
</div>
