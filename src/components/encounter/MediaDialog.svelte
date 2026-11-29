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
