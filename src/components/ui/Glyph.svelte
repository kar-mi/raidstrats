<script lang="ts" module>
  export type GlyphName = 'search' | 'grid' | 'book' | 'play' | 'close' | 'expand' | 'check' | 'link' | 'anchor' | 'chevron' | 'sun' | 'moon';
</script>

<script lang="ts">
  let { name, size = 20 }: { name: GlyphName; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if name === 'search'}<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>
  {:else if name === 'grid'}<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
  {:else if name === 'book'}<path d="M12 5v16M12 5C8 2 4 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-2-1-6-2-10 1Z"/>
  {:else if name === 'play'}<path d="m9 5 11 7-11 7Z"/>
  {:else if name === 'close'}<path d="m6 6 12 12M6 18 18 6"/>
  {:else if name === 'expand'}<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>
  {:else if name === 'chevron'}<path d="m6 9 6 6 6-6"/>
  {:else if name === 'check'}<path d="m5 12 4 4L19 6"/>
  {:else if name === 'link'}<path d="M14 3h7v7m0-7L10 14"/><path d="M10 4H4v16h16v-6"/>
  {:else if name === 'anchor'}<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L11.6 6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.6-1.6"/>
  {:else if name === 'sun'}<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>
  {:else if name === 'moon'}<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/>
  {/if}
</svg>
