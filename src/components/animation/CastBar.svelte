<script lang="ts">
  import type { AnimCast } from '../../types';

  let { cast, left }: { cast?: AnimCast; left: number } = $props();
</script>

<!-- Always takes up its space, so the arena doesn't jump between steps. -->
<div class="cast">
  {#if cast}
    <span>{cast.label}: {left.toFixed(1)}s left</span>
    <div class="track"><div class="fill" style:width="{(left / cast.totalS) * 100}%"></div></div>
  {/if}
</div>

<style>
  .cast {
    width: 100%;
    max-width: 320px;
    height: 34px;
    font-size: .8125rem;
    text-align: center;
  }
  .track {
    height: 7px;
    margin-top: 4px;
    border-radius: 4px;
    background: #26343d;
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: #e0524d;
  }
</style>
