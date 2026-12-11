<script lang="ts" module>
  export type SelectOption = { value: string; label: string };
</script>

<script lang="ts">
  import Glyph from './Glyph.svelte';

  let { options, value = $bindable(), onchange, label, id = `select-${Math.random().toString(36).slice(2, 8)}` }:
    { options: SelectOption[]; value: string; onchange?: (value: string) => void; label: string; id?: string } = $props();

  let open = $state(false);
  let active = $state(0);
  let root: HTMLDivElement;
  let list = $state<HTMLUListElement>();
  let typed = '';
  let typedTimer: ReturnType<typeof setTimeout>;

  const selectedIndex = $derived(Math.max(0, options.findIndex(o => o.value === value)));
  const selected = $derived(options[selectedIndex]);

  function show() {
    active = selectedIndex;
    open = true;
  }

  function choose(i: number) {
    const option = options[i];
    open = false;
    if (!option || option.value === value) return;
    value = option.value;
    onchange?.(option.value);
  }

  function move(i: number) {
    open = true;
    active = Math.min(options.length - 1, Math.max(0, i));
  }

  function typeahead(char: string) {
    clearTimeout(typedTimer);
    typed += char.toLowerCase();
    typedTimer = setTimeout(() => (typed = ''), 500);
    const start = typed.length === 1 ? active + 1 : active;
    for (let n = 0; n < options.length; n++) {
      const i = (start + n) % options.length;
      if (options[i].label.toLowerCase().startsWith(typed)) { move(i); return; }
    }
  }

  function onkeydown(e: KeyboardEvent) {
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); open ? move(active + 1) : show(); break;
      case 'ArrowUp': e.preventDefault(); open ? move(active - 1) : show(); break;
      case 'Home': if (open) { e.preventDefault(); move(0); } break;
      case 'End': if (open) { e.preventDefault(); move(options.length - 1); } break;
      case 'Enter': case ' ':
        if (e.key === ' ' && typed) { e.preventDefault(); typeahead(' '); break; }
        e.preventDefault(); open ? choose(active) : show(); break;
      case 'Escape': if (open) { e.preventDefault(); open = false; } break;
      case 'Tab': open = false; break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) typeahead(e.key);
    }
  }

  // Close when clicking anywhere outside the component.
  $effect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.contains(e.target as Node)) open = false; };
    window.addEventListener('pointerdown', away);
    return () => window.removeEventListener('pointerdown', away);
  });

  // Keep the highlighted option visible while navigating a scrolling list.
  $effect(() => {
    if (open) list?.children[active]?.scrollIntoView({ block: 'nearest' });
  });
</script>

<div class="select" class:open bind:this={root}>
  <button
    type="button"
    class="select-trigger"
    role="combobox"
    aria-label={label}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-controls="{id}-list"
    aria-activedescendant={open ? `${id}-${active}` : undefined}
    onclick={() => (open ? (open = false) : show())}
    {onkeydown}
  ><span class="select-value">{selected?.label}</span><Glyph name="chevron" size={14}/></button>
  {#if open}
    <ul class="select-list" id="{id}-list" role="listbox" aria-label={label} bind:this={list}>
      {#each options as o, i (o.value)}
        <!-- Keyboard handling lives on the trigger (combobox pattern), so options only need pointer events. -->
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <li
          id="{id}-{i}"
          role="option"
          aria-selected={o.value === value}
          class:active={i === active}
          onpointerenter={() => (active = i)}
          onpointerdown={e => e.preventDefault()}
          onclick={() => choose(i)}
        ><span>{o.label}</span>{#if o.value === value}<Glyph name="check" size={15}/>{/if}</li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .select {
    position: relative;
    display: inline-block;
    min-width: 160px;
    max-width: 100%;
  }
  /* Button with a chevron. */
  .select-trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    height: var(--control-md);
    background: var(--control-bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 0 8px 0 12px;
    font-size: .875rem;
    font-weight: 500;
    color: var(--fg);
    text-align: left;
    cursor: pointer;
  }
  .select-trigger:hover,
  .select.open .select-trigger {
    background: var(--control-bg-hover);
  }
  .select-value {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* Action menu overlay. */
  .select-list {
    position: absolute;
    z-index: 20;
    top: calc(100% + 4px);
    left: 0;
    min-width: 100%;
    max-width: min(480px,calc(100vw - 32px));
    max-height: min(320px,60vh);
    overflow: auto;
    margin: 0;
    padding: 8px;
    list-style: none;
    background: var(--bg-overlay);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-overlay);
  }
  .select-list li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: var(--control-md);
    padding: 0 8px;
    border-radius: var(--radius);
    font-size: .875rem;
    color: var(--fg);
    cursor: pointer;
    white-space: nowrap;
  }
  .select-list li.active {
    background: var(--neutral-muted);
  }
  .select-list li[aria-selected=true] {
    font-weight: 600;
  }
</style>
