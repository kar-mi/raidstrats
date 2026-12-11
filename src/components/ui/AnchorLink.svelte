<script lang="ts">
  import Glyph from './Glyph.svelte';

  /** A copy-link button for the heading of the element with this id. Keeps `?strategy=` in the copied URL. */
  let { id, label }: { id: string; label: string } = $props();
  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy() {
    history.replaceState(history.state, '', `${location.pathname}${location.search}#${id}`);
    try {
      await navigator.clipboard.writeText(location.href);
      copied = true;
      clearTimeout(timer);
      timer = setTimeout(() => (copied = false), 1600);
    } catch {}
  }

  $effect(() => () => clearTimeout(timer));
</script>

<button class="anchor-link" class:copied type="button" onclick={copy} aria-label="Copy link to {label}" title="Copy link">
  <Glyph name={copied ? 'check' : 'anchor'} size={15}/>{#if copied}<span>Copied</span>{/if}
</button>
<span class="sr-only" aria-live="polite">{copied ? `Link to ${label} copied` : ''}</span>

<style>
  .anchor-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    vertical-align: middle;
    margin-left: 6px;
    height: 24px;
    padding: 0 6px;
    border: 0;
    border-radius: var(--radius);
    background: none;
    color: var(--fg-muted);
    font-size: .75rem;
    font-weight: 400;
    opacity: 0;
    transition: opacity .12s;
  }
  :global(:hover) > .anchor-link,
  .anchor-link:focus-visible,
  .anchor-link.copied {
    opacity: 1;
  }
  .anchor-link:hover {
    color: var(--fg);
    background: var(--neutral-muted);
  }
  .anchor-link.copied {
    color: var(--accent-fg);
  }
  @media (hover: none) {
    .anchor-link {
      opacity: 1;
    }
  }
</style>
