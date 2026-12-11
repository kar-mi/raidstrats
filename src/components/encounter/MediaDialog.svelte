<script lang="ts">
  import { encounterMedia } from '../../lib/EncounterMedia.svelte';
  import MechanicAnimation from '../animation/MechanicAnimation.svelte';
  import CopyLinkButton from '../ui/CopyLinkButton.svelte';
  import Glyph from '../ui/Glyph.svelte';

  const shared = encounterMedia();
  const media = $derived(shared.media);
  const title = $derived(media?.kind === 'image' ? media.caption : media?.animation.title);
  let dialog: HTMLDialogElement;

  $effect(() => {
    // Back/Forward can clear `media` while the dialog is still open.
    if (!media) { if (dialog.open) dialog.close(); return; }
    if (!dialog.open) dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  });

  $effect(() => {
    // Mirror the enlarged animation's choices in ?variation=, so the address bar links to what is shown.
    if (media?.kind !== 'animation') return;
    shared.choicesFor(media.animation);
    shared.replaceVariation(media.animation);
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} class="image-dialog" aria-label="Enlarged strategy diagram" onclose={() => shared.close()} onclick={e => { if (e.target === e.currentTarget) dialog.close(); }}>
  {#if media}
    <!-- svelte-ignore a11y_autofocus (focus the close button when the modal opens) -->
    <div class="dialog-toolbar"><span>{title}</span><div class="dialog-actions">{#if media.kind === 'animation'}{@const animation = media.animation}<CopyLinkButton class="copy-link" href={() => shared.href(animation)} label={media.animation.title}/>{/if}<button autofocus onclick={() => dialog.close()} aria-label="Close enlarged {media.kind === 'image' ? 'diagram' : 'animation'}"><Glyph name="close"/></button></div></div>
    {#if media.kind === 'image'}
      <img src={media.src} alt={media.alt}/>
    {:else}
      {@const animation = media.animation}
      <div class="anim-dialog-body"><MechanicAnimation animation={media.animation} startKey={media.startKey} bind:choices={() => shared.choicesFor(animation), c => shared.setChoices(animation, c ?? {})} large/></div>
    {/if}
  {/if}
</dialog>

<style>
  .image-dialog {
    padding: 0;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--bg-overlay);
    color: var(--fg);
    box-shadow: var(--shadow-overlay);
    max-width: min(1050px,94vw);
    max-height: 92vh;
  }
  .image-dialog::backdrop {
    background: rgb(0 0 0 / .8);
  }
  .dialog-toolbar {
    padding: 8px 8px 8px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    font-size: .875rem;
    font-weight: 600;
    border-bottom: 1px solid var(--border-muted);
  }
  .dialog-actions {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .dialog-actions :global(.copy-link) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--control-md);
    height: var(--control-md);
    padding: 0;
    border: 0;
    border-radius: var(--radius);
    background: none;
    color: var(--fg-muted);
  }
  .dialog-actions :global(.copy-link:hover) {
    color: var(--fg);
    background: var(--neutral-muted);
  }
  @media (max-width: 899px) {
    .dialog-toolbar {
      font-size: .8125rem;
    }
    .image-dialog {
      width: 94vw;
    }
  }
  .anim-dialog-body {
    overflow: visible;
  }
</style>
