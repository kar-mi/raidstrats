<script lang="ts">
  import Glyph from './Glyph.svelte';

  /** An icon button that copies `href` to the clipboard, briefly showing a check. */
  let { href, label, class: className = '' }: { href: () => string; label: string; class?: string } = $props();
  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy() {
    try {
      await navigator.clipboard.writeText(href());
      copied = true;
      clearTimeout(timer);
      timer = setTimeout(() => (copied = false), 1600);
    } catch {}
  }

  $effect(() => () => clearTimeout(timer));
</script>

<button class={className} class:copied type="button" onclick={copy} aria-label="Copy link to {label}" title={copied ? 'Copied' : 'Copy link'}>
  <Glyph name={copied ? 'check' : 'anchor'} size={16}/>
</button>
<span class="sr-only" aria-live="polite">{copied ? `Link to ${label} copied` : ''}</span>

<style>
  .copied {
    color: var(--accent-fg);
  }
</style>
