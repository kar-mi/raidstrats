<script lang="ts">
  import type { Game, Raid } from '../../types';
  import { formatDate, pad, plural } from '../../lib/format';
  import { encounterPath } from '../../lib/routes';
  import { tagNames } from '../../lib/tags';

  let { raid, game }: { raid: Raid; game: Game } = $props();
  const tags = $derived(tagNames(game, raid.tags));
</script>

<main id="main" class="raid-page">
  <section class="raid-banner">
    {#if raid.image}<img src={raid.image} alt=""/>{/if}
    <div>
      <span class="eyebrow">{game.name} / RAID GUIDE</span>
      <h1>{raid.name}</h1>
      <p>{raid.description}</p>
      <span class="pills">{#each tags.length ? tags : [raid.difficulty ?? 'Raid guide'] as t}<span class="pill">{t}</span>{/each}</span>{#if raid.status === 'draft'}<span class="pill">Draft</span>{/if}<span class="banner-count">{plural(raid.encounters.length, 'encounter')}{#if raid.published} · Published <time datetime={raid.published}>{formatDate(raid.published)}</time>{/if}</span>
    </div>
  </section>
  <div class="section-heading"><div><span class="eyebrow">ONE PULL AT A TIME</span><h2>Encounters</h2></div><p>Read the plan before you step inside.</p></div>
  <div class="encounter-list">
    {#each raid.encounters as e, i (e.id)}
      <a href={encounterPath(raid, e)}>
        <span class="encounter-number">{pad(i + 1)}</span>
        <div><h3>{e.name}</h3><p>{e.subtitle}</p></div>
        <span class="encounter-strategies">{plural(e.strategies.length, 'strategy', 'strategies')}</span>
        <span class="read-guide">Read guide</span>
      </a>
    {/each}
  </div>
</main>

<style>
  .raid-page {
    padding-bottom: 70px;
  }
  .raid-banner {
    position: relative;
    isolation: isolate;
    min-height: 340px;
    border: 1px solid var(--line);
    border-radius: 8px;
    overflow: hidden;
    display: flex;
    align-items: center;
    background: #172630;
  }
  .raid-banner > img {
    position: absolute;
    width: 65%;
    height: 100%;
    object-fit: cover;
    right: 0;
    z-index: -2;
  }
  .raid-banner:after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg,#15212c 25%,#15212ce0 48%,#15212c15);
    z-index: -1;
  }
  .raid-banner > div {
    padding: 40px;
    max-width: 680px;
  }
  .raid-banner h1 {
    font-size: 2.9rem;
    margin: 18px 0;
  }
  .raid-banner p {
    margin-bottom: 25px;
  }
  .banner-count {
    font-size: .8125rem;
    color: #a1b1be;
    margin-left: 18px;
  }
  .encounter-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .encounter-list > a {
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 25px;
    border: 1px solid var(--line);
    border-radius: 7px;
    background: var(--panel);
  }
  .encounter-list > a:hover {
    border-color: #52796f;
    color: inherit;
  }
  .encounter-number {
    font-size: 1.3rem;
    font-weight: 300;
    color: #6f8b99;
  }
  .encounter-list h3 {
    margin-bottom: 7px;
  }
  .encounter-list p {
    font-size: .875rem;
  }
  .encounter-strategies {
    margin-left: auto;
    color: #91a4b2;
    font-size: .8125rem;
  }
  .read-guide {
    font-size: .8125rem;
    color: var(--accent);
    margin-left: 25px;
  }
  .pills {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 8px;
    vertical-align: middle;
  }
  @media (max-width: 760px) {
    .banner-count {
      display: block;
      margin: 12px 0 0;
    }
    .raid-banner {
      min-height: 330px;
    }
    .raid-banner > div {
      padding: 26px;
    }
    .raid-banner h1 {
      font-size: 2.3rem;
    }
    .raid-banner > img {
      width: 100%;
      opacity: .5;
    }
    .raid-banner:after {
      background: linear-gradient(90deg,#15212cdd,#15212c77);
    }
    .encounter-list > a {
      padding: 20px 16px;
      gap: 15px;
      flex-wrap: wrap;
    }
    .encounter-list h3 {
      font-size: 1rem;
    }
    .encounter-list p {
      font-size: .8125rem;
    }
    .encounter-strategies {
      margin-left: 38px;
    }
    .read-guide {
      margin-left: auto;
    }
    .raid-page {
      padding-bottom: 45px;
    }
  }
</style>
