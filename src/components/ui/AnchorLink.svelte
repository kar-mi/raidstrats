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
<span class="visually-hidden" aria-live="polite">{copied ? `Link to ${label} copied` : ''}</span>

<style>
  .anchor-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    vertical-align: middle;
    margin-left: 8px;
    padding: 3px 5px;
    border: 0;
    border-radius: 4px;
    background: none;
    color: #6c8792;
    font-size: .75rem;
    opacity: 0;
    transition: opacity .15s;
  }
  :global(:hover) > .anchor-link,
  .anchor-link:focus-visible,
  .anchor-link.copied {
    opacity: 1;
  }
  .anchor-link:hover {
    color: #d0e1e8;
    background: #17232b;
  }
  .anchor-link.copied {
    color: #a3e3d0;
  }
  @media (hover: none) {
    .anchor-link {
      opacity: 1;
    }
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
