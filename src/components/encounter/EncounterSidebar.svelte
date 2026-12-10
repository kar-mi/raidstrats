<script lang="ts">
  import type { Encounter, Raid } from '../../types';
  import { pad } from '../../lib/format';
  import { encounterPath, gamePath } from '../../lib/routes';

  let { raid, encounter }: { raid: Raid; encounter: Encounter } = $props();
</script>

<div class="encounter-nav">
  <a class="all-raids" href={gamePath(raid.gameId)}>← All raids</a>
  <p class="sidebar-raid">{raid.name}</p>
  <span class="eyebrow">ENCOUNTERS</span>
  <nav aria-label="Encounters">
    {#each raid.encounters as e, i (e.id)}
      {@const current = e.id === encounter.id}
      <a class={current ? 'selected' : ''} aria-current={current ? 'page' : undefined} href={encounterPath(raid, e)}><span>{pad(i + 1)}</span>{e.name}</a>
    {/each}
  </nav>
</div>

<style>
  .encounter-nav {
    margin-bottom: 35px;
  }
  .all-raids {
    display: inline-block;
    font-size: .75rem;
    color: var(--muted);
    margin-top: 9px;
  }
  .all-raids:hover {
    color: var(--accent);
  }
  .sidebar-raid {
    font-size: .9375rem;
    font-weight: 550;
    line-height: 1.4;
    margin: 8px 0 35px;
    color: #ccdadf;
  }
  .eyebrow {
    color: #728998;
    font-size: .6875rem;
    letter-spacing: .1em;
    margin-bottom: 15px;
  }
  nav {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  nav a {
    font-size: .8125rem;
    padding: 12px 10px;
    color: #91a7b5;
    line-height: 1.5;
    border-radius: 4px;
    border-left: 2px solid transparent;
  }
  nav a.selected {
    background: #1b302c;
    color: #a3e3d0;
    border-left-color: #87ddc7;
  }
  nav a:hover {
    background: #17232b;
    color: #d0e1e8;
  }
  nav a span {
    margin-right: 11px;
    color: #6c8792;
    font-size: .75rem;
  }
  @media (max-width: 899px) {
    .encounter-nav {
      margin-bottom: 20px;
    }
    .sidebar-raid {
      margin-bottom: 20px;
    }
  }
</style>
