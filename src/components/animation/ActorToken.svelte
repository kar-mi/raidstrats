<svelte:options namespace="svg"/>

<script lang="ts">
  import type { AnimActor, Point } from '../../types';
  import type { FullState } from '../../lib/animation/FrameResolver';
  import { palette } from '../../lib/animation/palette';

  let { actor, state, at, dead }: { actor: AnimActor; state: FullState; at: Point; dead: boolean } = $props();
</script>

<g class="actor" transform="translate({at.x} {at.y})">
  {#if actor.kind === 'boss'}
    <circle r="14" fill={palette.boss.fill} stroke={palette.boss.stroke} stroke-width="1"/>
    <text y="2.5" font-size="7" fill={palette.boss.text}>{actor.label}</text>
  {:else if actor.kind === 'add' && dead}
    <circle r="7" fill={palette.deadAdd.fill} stroke={palette.deadAdd.stroke} stroke-width=".8"/>
    <path d="m-3.5-3.5 7 7m0-7-7 7" stroke={palette.deadAdd.cross} stroke-width="1.4" stroke-linecap="round"/>
  {:else if actor.kind === 'add'}
    <circle r="7" fill={palette.add.fill} stroke={palette.add.stroke} stroke-width=".8"/>
    <text y="2" font-size="5.5" fill={palette.add.text} font-weight="700">{actor.label}</text>
  {:else}
    {#if state.color}<circle r="9" fill="none" stroke={palette.colors[state.color]} stroke-width="2.2"/>{/if}
    <circle r="6.5" fill={palette.roles[actor.role ?? 'dps']} stroke={palette.outline} stroke-width=".8"/>
    <text y="2.2" font-size="5.5" font-weight="700" fill={palette.ink}>{actor.label}</text>
    {#if state.marker === 'eye'}
      <g transform="translate(0 -13)">
        <circle r="5.5" fill={palette.outline} stroke={palette.danger} stroke-width=".8"/>
        <path d="M-4 0Q0-3.8 4 0Q0 3.8-4 0Z" fill="#fff"/>
        <circle r="1.6" fill={palette.danger}/>
      </g>
    {/if}
  {/if}
</g>

<style>
  .actor {
    font-family: system-ui, sans-serif;
    text-anchor: middle;
  }
</style>
