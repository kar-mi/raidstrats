<script lang="ts">
  let { compact = false }: { compact?: boolean } = $props();
</script>

<div class="sample-notice {compact ? 'compact' : ''}">
  <span class="sample-icon">i</span>
  <p><strong>Sample content</strong>{compact ? ' · Fictional encounter, for preview only.' : ' — This is a preview library. Raid names, mechanics, and diagrams are fictional. Actual strategies are coming with your input.'}</p>
</div>
