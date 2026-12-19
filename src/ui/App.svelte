<script lang="ts">
  import { onMount } from 'svelte';
  import { game, type Tab } from './game.svelte';
  import ResourceBar from './components/ResourceBar.svelte';
  import BaseGrid from './components/BaseGrid.svelte';
  import BayPanel from './components/BayPanel.svelte';

  onMount(() => {
    game.start();
    return () => { game.persist(); game.stop(); };
  });

  const tabs: { id: Tab; label: string }[] = [{ id: 'base', label: 'Station' }];
</script>

<div class="shell">
  <div class="top">
    <h1>Base spatiale</h1>
    <nav class="tabs" aria-label="Sections">
      {#each tabs as t (t.id)}
        <button class="tab" class:on={game.tab === t.id} aria-current={game.tab === t.id ? 'page' : undefined} onclick={() => (game.tab = t.id)}>{t.label}</button>
      {/each}
    </nav>
  </div>
  <ResourceBar />

  <main>
    {#if game.tab === 'base'}
      <div class="base">
        <BaseGrid />
        <BayPanel />
      </div>
    {/if}
  </main>
</div>

<style>
  .shell { max-width: 1200px; margin: 0 auto; padding: 0.75rem clamp(0.5rem, 2vw, 1.5rem) 3rem; display: grid; gap: 0.75rem; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
  h1 { font-family: var(--display); font-weight: 600; font-size: 1.4rem; margin: 0; letter-spacing: 0.02em; }
  .tabs { display: flex; gap: 0.25rem; flex-wrap: wrap; }
  .tab { position: relative; min-height: 44px; padding: 0.4rem 0.9rem; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--muted); font: inherit; font-weight: 600; cursor: pointer; }
  .tab.on { color: var(--cream); border-color: var(--seam-strong); background: var(--panel); }
  .base { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(18rem, 1fr); gap: 0.75rem; align-items: start; }
  @media (max-width: 700px) {
    .base { grid-template-columns: 1fr; }
    .top { flex-direction: column; align-items: stretch; }
    .tabs { overflow-x: auto; flex-wrap: nowrap; }
  }
</style>
