<script lang="ts">
  import type { StrategyView } from '../../lib/StrategyView';
  import type { AnimationStates, Media } from '../../lib/AnimationStates.svelte';
  import { pad } from '../../lib/routes';
  import Glyph from '../ui/Glyph.svelte';
  import HpBar from '../ui/HpBar.svelte';
  import PhaseBody from './PhaseBody.svelte';

  let { view, states, paused, onenlarge }: { view: StrategyView; states: AnimationStates; paused: boolean; onenlarge: (media: Media) => void } = $props();
</script>

<section id="timeline" class="fight-group">
  <h2>Fight timeline</h2>
  <ol class="timeline">
    {#each view.timeline as p, i (p.id)}
      {@const unlocked = view.unlockedAt(p)}
      <li id="phase-{p.id}" class="timeline-entry">
        <div class="timeline-marker">{#if p.hp}<HpBar windows={p.hp} approx={p.hpApprox}/>{:else}<span class="phase-number">{pad(i + 1)}</span>{/if}</div>
        <div class="timeline-body">
          <h3>{p.title}</h3>
          <PhaseBody phase={p} {states} {paused} {onenlarge}/>
          {#if unlocked.length}
            <p class="unlocks"><Glyph name="check" size={16}/><span>New attacks from here: {#each unlocked as a, ai (a.id)}{ai ? ', ' : ''}<a href="#attack-{a.id}">{a.name}</a>{/each}</span></p>
          {/if}
        </div>
      </li>
    {/each}
  </ol>
</section>
