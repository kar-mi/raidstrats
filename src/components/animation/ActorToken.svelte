<svelte:options namespace="svg"/>

<script lang="ts">
  import type { AnimActor, PlayerColor, Point } from '../../types';
  import type { FullState } from '../../lib/animation/FrameResolver';
  import { palette } from '../../lib/animation/palette';

  let { actor, state, at, dead, cracked = false, invuln = false, color }: { actor: AnimActor; state: FullState; at: Point; dead: boolean; cracked?: boolean; invuln?: boolean; color?: PlayerColor } = $props();
</script>

<g class="actor" transform="translate({at.x} {at.y})">
  {#if actor.kind === 'boss'}
    <circle r={actor.small ? 10 : 14} fill={palette.boss.fill} stroke={palette.boss.stroke} stroke-width="1"/>
    <text y={actor.small ? 1.9 : 2.5} font-size={actor.small ? 5.2 : 7} fill={palette.boss.text}>{actor.label}</text>
  {:else if actor.kind === 'boulder'}
    {#if dead}
      <path d="M-12-5-3-10-5 0ZM4-9 13-3 4 2ZM-9 5-1 3-3 12ZM4 5 12 7 5 13Z" fill={palette.boulder.rubble} stroke={palette.boulder.rubbleStroke} stroke-width=".8"/>
    {:else}
      <path d="M-14-6-7-14 7-13 15-4 12 10 1 15-12 9Z" fill={palette.boulder.fill} stroke={palette.boulder.stroke} stroke-width="1.4"/>
      <path d="M-7-14-3-3 7-13M-3-3 12 10M-3-3-12 9" fill="none" stroke={palette.boulder.crack} stroke-width="1"/>
    {/if}
  {:else if actor.kind === 'bomb'}
    {#if dead}
      <path d="M-7-3-2-6-3 0ZM3-6 7-1 2 0ZM-5 3 0 2-1 7ZM3 3 7 4 3 7Z" fill={palette.bomb.rubble} stroke={palette.bomb.rubbleStroke} stroke-width=".6"/>
    {:else}
      <path d="M2.6-5.6Q4.5-9.5 7.5-8.5" fill="none" stroke={palette.bomb.fuse} stroke-width="1.1" stroke-linecap="round"/>
      <circle cx="7.6" cy="-8.6" r="1.7" fill={palette.bomb.spark} stroke={palette.bomb.sparkGlow} stroke-width=".5"/>
      <rect x="0.4" y="-7.4" width="4" height="3" rx=".6" transform="rotate(30 2.4 -5.9)" fill={palette.bomb.cap} stroke={palette.bomb.stroke} stroke-width=".5"/>
      <circle r="6" fill={palette.bomb.body} stroke={palette.bomb.stroke} stroke-width=".9"/>
      <circle cx="-2" cy="-2" r="1.6" fill={palette.bomb.shine} fill-opacity=".35"/>
    {/if}
  {:else if actor.kind === 'orb'}
    {@const orb = palette.orbs[color ?? 'white']}
    {#if !dead}<circle r="3.2" fill={orb.fill} stroke={orb.stroke} stroke-width=".9"/>{/if}
  {:else if actor.kind === 'spear'}
    {@const glow = color ? palette.orbs[color] : undefined}
    {#if glow}
      <ellipse cy="-6" rx="13" ry="26" fill={glow.fill} fill-opacity=".18" stroke={glow.stroke} stroke-opacity=".45" stroke-width="1"/>
      <ellipse cy="-6" rx="8" ry="23" fill={glow.fill} fill-opacity=".4" stroke={glow.stroke} stroke-opacity=".8" stroke-width=".8"/>
    {/if}
    <line y1="14" y2="-14" stroke={glow ? glow.stroke : palette.boss.stroke} stroke-width="2" stroke-linecap="round"/>
    <path d="M0-26 4-14H-4Z" fill={glow ? glow.fill : palette.boss.text} stroke={glow ? glow.stroke : palette.boss.stroke} stroke-width="1" stroke-linejoin="round"/>
  {:else if actor.kind === 'blade' && dead}
    <path d="M-9-5-3-7-5-1ZM4-8 9-3 3-2ZM-6 4-1 3-3 9ZM3 3 8 5 4 9Z" fill={palette.deadAdd.cross}/>
  {:else if actor.kind === 'blade'}
    <path d="M0-10 2.7-6.5 7.1-7.1 6.5-2.7 10 0 6.5 2.7 7.1 7.1 2.7 6.5 0 10-2.7 6.5-7.1 7.1-6.5 2.7-10 0-6.5-2.7-7.1-7.1-2.7-6.5ZM5.5 0A5.5 5.5 0 1 0-5.5 0A5.5 5.5 0 1 0 5.5 0Z" fill={palette.blade.fill} stroke={palette.blade.stroke} stroke-width="1" fill-rule="evenodd"/>
  {:else if actor.kind === 'crystal' && dead}
    <path d="m-3.5-3.5 7 7m0-7-7 7" stroke={palette.deadAdd.cross} stroke-width="1.2" stroke-linecap="round"/>
  {:else if actor.kind === 'crystal' && actor.large}
    <path d="M0-14 10.5 0 0 14-10.5 0Z" fill={palette.crystal.fill} fill-opacity=".4" stroke={palette.crystal.stroke} stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M0-14V14M-10.5 0H10.5" stroke={palette.crystal.stroke} stroke-opacity=".5" stroke-width=".6"/>
  {:else if actor.kind === 'crystal'}
    <circle r="9" fill={palette.crystal.fill} fill-opacity=".16" stroke={palette.crystal.fill} stroke-opacity=".7" stroke-width=".6"/>
    <path d="M0-4.8 3 0 0 4.8-3 0Z" fill={palette.crystal.fill} stroke={palette.crystal.stroke} stroke-width=".8"/>
    {#if cracked}<path d="M-.7-4 1-1.4-1 .7 .7 3.4" fill="none" stroke={palette.ink} stroke-width=".9"/>{/if}
  {:else if actor.kind === 'add' && dead}
    <circle r="7" fill={palette.deadAdd.fill} stroke={palette.deadAdd.stroke} stroke-width=".8"/>
    <path d="m-3.5-3.5 7 7m0-7-7 7" stroke={palette.deadAdd.cross} stroke-width="1.4" stroke-linecap="round"/>
  {:else if actor.kind === 'add'}
    <circle r="7" fill={palette.add.fill} stroke={palette.add.stroke} stroke-width=".8"/>
    <text y="2" font-size="5.5" fill={palette.add.text} font-weight="700">{actor.label}</text>
  {:else if dead}
    <circle r="6.5" fill={palette.deadAdd.fill} stroke={palette.deadAdd.stroke} stroke-width=".8"/>
    <text y="2.2" font-size="5.5" font-weight="700" fill={palette.deadAdd.cross}>{actor.label}</text>
    <path d="m-4.5-4.5 9 9m0-9-9 9" stroke={palette.danger} stroke-width="1.2" stroke-linecap="round"/>
  {:else}
    {#if invuln}<circle r="10.5" fill={palette.barrier.fill} fill-opacity=".4" stroke={palette.barrier.stroke} stroke-width="1.8"/>{/if}
    <circle r="6.5" fill={palette.roles[actor.role ?? 'dps']} stroke={palette.outline} stroke-width=".8"/>
    <text y="2.2" font-size="5.5" font-weight="700" fill={palette.ink}>{actor.label}</text>
    {#if state.marker === 'eye'}
      <g transform="translate(0 -13)">
        <circle r="5.5" fill={palette.outline} stroke={palette.danger} stroke-width=".8"/>
        <path d="M-4 0Q0-3.8 4 0Q0 3.8-4 0Z" fill="#fff"/>
        <circle r="1.6" fill={palette.danger}/>
      </g>
    {:else if typeof state.marker === 'number'}
      <g transform="translate(0 -17)">
        <path d="M0 9-4 4H4Z" fill={palette.marker.stroke}/>
        <circle r="7" fill={palette.marker.fill} stroke={palette.marker.stroke} stroke-width="1.3"/>
        <text y="2.8" font-size="8" font-weight="800" fill={palette.marker.text}>{state.marker}</text>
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
