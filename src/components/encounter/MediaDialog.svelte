<script lang="ts">
  import type { AnimationStates, Media } from '../../lib/AnimationStates.svelte';
  import MechanicAnimation from '../animation/MechanicAnimation.svelte';
  import Glyph from '../ui/Glyph.svelte';

  let { media = $bindable(), states }: { media?: Media; states: AnimationStates } = $props();
  let dialog: HTMLDialogElement;

  $effect(() => {
    if (!media) return;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} class="image-dialog" aria-label="Enlarged strategy diagram" onclose={() => (media = undefined)} onclick={e => { if (e.target === e.currentTarget) dialog.close(); }}>
  {#if media?.kind === 'image'}
    <!-- svelte-ignore a11y_autofocus (focus the close button when the modal opens) -->
    <div class="dialog-toolbar"><span>{media.caption}</span><button autofocus onclick={() => dialog.close()} aria-label="Close enlarged diagram"><Glyph name="close"/></button></div>
    <img src={media.src} alt={media.alt}/>
  {:else if media?.kind === 'animation'}
    <!-- svelte-ignore a11y_autofocus (focus the close button when the modal opens) -->
    <div class="dialog-toolbar"><span>{media.animation.title}</span><button autofocus onclick={() => dialog.close()} aria-label="Close enlarged animation"><Glyph name="close"/></button></div>
    <div class="anim-dialog-body"><MechanicAnimation animation={media.animation} startKey={media.startKey} bind:choices={states.choices[media.animation.id]} large/></div>
  {/if}
</dialog>

<style>
  .image-dialog {
    padding: 0;
    border: 1px solid #526470;
    border-radius: 9px;
    background: #101820;
    color: #dce8ed;
    max-width: min(1050px,94vw);
    max-height: 92vh;
  }
  .image-dialog::backdrop {
    background: #04090de8;
    backdrop-filter: blur(5px);
  }
  .dialog-toolbar {
    padding: 14px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    font-size: .875rem;
  }
  @media (max-width: 760px) {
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
