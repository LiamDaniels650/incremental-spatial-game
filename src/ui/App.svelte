<script lang="ts">
  import { onMount } from 'svelte';
  import { game, type Tab } from './game.svelte';
  import { RESEARCH } from '../content/research';
  import { UPGRADES } from '../content/upgrades';
  import { canRefound, canBuyUpgrade } from '../systems/refoundation';
  import { canResearch } from '../systems/research';
  import { era } from '../systems/unlocks';
  import ResourceBar from './components/ResourceBar.svelte';
  import BaseGrid from './components/BaseGrid.svelte';
  import BayPanel from './components/BayPanel.svelte';
  import ResearchTab from './components/ResearchTab.svelte';
  import Journal from './components/Journal.svelte';
  import RefoundationTab from './components/RefoundationTab.svelte';
  import OptionsTab from './components/OptionsTab.svelte';
  import EventCard from './components/EventCard.svelte';
  import OfflineBanner from './components/OfflineBanner.svelte';
  import Toasts from './components/Toasts.svelte';
  import ConfirmDialog from './components/ConfirmDialog.svelte';

  onMount(() => {
    game.start();
    return () => { game.persist(); game.stop(); };
  });

  const s = $derived(game.state);
  const showRefound = $derived(era(s) >= 2 || s.prestige.refoundations > 0);
  const tabs = $derived<{ id: Tab; label: string; badge: boolean }[]>([
    { id: 'base', label: 'Station', badge: false },
    { id: 'research', label: 'Recherche', badge: RESEARCH.some(r => canResearch(s, r.id)) },
    { id: 'journal', label: 'Journal', badge: false },
    ...(showRefound ? [{ id: 'refoundation' as Tab, label: 'Refondation', badge: canRefound(s) || UPGRADES.some(u => canBuyUpgrade(s, u.id)) }] : []),
    { id: 'options', label: 'Options', badge: false },
  ]);
</script>

<div class="shell">
  <div class="top">
    <h1>Base spatiale <span class="era">ère {era(s)}</span></h1>
    <nav class="tabs" aria-label="Sections">
      {#each tabs as t (t.id)}
        <button class="tab" class:on={game.tab === t.id} aria-current={game.tab === t.id ? 'page' : undefined} onclick={() => (game.tab = t.id)}>
          {t.label}{#if t.badge}<span class="badge" aria-label="action possible"></span>{/if}
        </button>
      {/each}
    </nav>
  </div>
  <ResourceBar />
  <OfflineBanner />
  <EventCard />

  <main>
    {#if game.tab === 'base'}
      <div class="base">
        <BaseGrid />
        <BayPanel />
      </div>
    {:else if game.tab === 'research'}
      <ResearchTab />
    {:else if game.tab === 'journal'}
      <Journal />
    {:else if game.tab === 'refoundation'}
      <RefoundationTab />
    {:else}
      <OptionsTab />
    {/if}
  </main>
</div>
<Toasts />
<ConfirmDialog />

<style>
  .shell { max-width: 1200px; margin: 0 auto; padding: 0.75rem clamp(0.5rem, 2vw, 1.5rem) 3rem; display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
  main { min-width: 0; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
  h1 { font-family: var(--display); font-weight: 600; font-size: 1.4rem; margin: 0; letter-spacing: 0.02em; }
  .era { font-size: 0.85rem; color: var(--amber); font-weight: 500; margin-left: 0.4rem; }
  .tabs { display: flex; gap: 0.25rem; flex-wrap: wrap; }
  .tab { position: relative; min-height: 44px; padding: 0.4rem 0.9rem; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--muted); font: inherit; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .tab.on { color: var(--cream); border-color: var(--seam-strong); background: var(--panel); }
  .badge { position: absolute; top: 8px; right: 5px; width: 7px; height: 7px; border-radius: 50%; background: var(--amber); }
  .base { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(18rem, 1fr); gap: 0.75rem; align-items: start; }
  @media (max-width: 700px) {
    .base { grid-template-columns: 1fr; }
    .top { flex-direction: column; align-items: stretch; }
    .tabs { overflow-x: auto; flex-wrap: nowrap; min-width: 0; max-width: 100%; }
    .top > * { min-width: 0; }
  }
</style>
