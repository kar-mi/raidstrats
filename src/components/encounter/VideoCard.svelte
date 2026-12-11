<script lang="ts">
  import type { Strategy, Video } from '../../types';
  import { phaseAnchor } from '../../lib/StrategyView';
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
    {#if phase}<a class="phase-reference" href="#{phaseAnchor(phase.id)}">{phase.title}</a>{/if}
  </div>
</div>

<style>
  .video-card {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
  }
  .video-load {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    width: 100%;
    min-height: 180px;
    background: var(--bg-subtle);
    border-bottom: 1px solid var(--border);
  }
  .video-load:hover {
    background: var(--control-bg);
  }
  .video-load > span {
    font-size: 1rem;
    font-weight: 600;
  }
  .video-load small {
    display: block;
    font-size: .75rem;
    font-weight: 400;
    color: var(--fg-muted);
    margin-top: 4px;
  }
  .video-card iframe {
    display: block;
    width: 100%;
    aspect-ratio: 16/9;
    border: 0;
  }
  .video-details {
    padding: 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .video-details > a {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .video-details .phase-reference {
    color: var(--accent-fg);
    font-size: .8125rem;
  }
  .embed-help {
    font-size: .8125rem;
    padding: 8px 16px;
  }
</style>
