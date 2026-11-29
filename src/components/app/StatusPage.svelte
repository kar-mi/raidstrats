<script lang="ts">
  let { error, onretry }: { error: string; onretry: () => void } = $props();
</script>

<main id="main" class="status-page">
  {#if error}
    <h1>Unable to load the library</h1>
    <p>{error}</p>
    <button class="button" onclick={onretry}>Try again</button>
  {:else}
    <p role="status">Loading the raid library…</p>
  {/if}
</main>
