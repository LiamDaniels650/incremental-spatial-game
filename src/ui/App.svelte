<script lang="ts">
  import { onMount } from 'svelte';
  import ConfirmDialog from './components/ConfirmDialog.svelte';
  import DayPanel from './components/DayPanel.svelte';
  import DayReport from './components/DayReport.svelte';
  import EventCard from './components/EventCard.svelte';
  import StreetScene from './components/StreetScene.svelte';
  import Toasts from './components/Toasts.svelte';
  import TopBar from './components/TopBar.svelte';
  import FinanceTab from './tabs/FinanceTab.svelte';
  import JournalTab from './tabs/JournalTab.svelte';
  import OptionsTab from './tabs/OptionsTab.svelte';
  import ProductsTab from './tabs/ProductsTab.svelte';
  import ShopTab from './tabs/ShopTab.svelte';
  import StockTab from './tabs/StockTab.svelte';
  import TeamTab from './tabs/TeamTab.svelte';
  import { DISTRICTS } from '../content/districts';
  import { currentObjective } from '../systems/progress';
  import { game } from './game.svelte';
  import { TABS } from './labels';

  onMount(() => game.start());

  const s = $derived(game.state);
  const shops = $derived(s.shops);
  const shop = $derived(shops.find(x => x.id === game.shopId) ?? shops.find(x => !DISTRICTS[x.district].market) ?? shops[0]);
  const tabs = $derived(TABS.filter(t => !t.minStage || s.stage >= t.minStage));
  const objective = $derived(currentObjective(s));
  const blocked = $derived(!!s.event);
</script>

<TopBar />

<div class="page">
  <StreetScene {shop} />

  {#if objective}
    <p class="mission"><span class="muted">Mission</span> {objective.text}</p>
  {/if}

  {#if shops.length > 1}
    <div class="chips shops" role="group" aria-label="Point de vente affiché">
      {#each shops as sh}
        <button class="chip" aria-pressed={sh.id === shop?.id} onclick={() => (game.shopId = sh.id)}>{DISTRICTS[sh.district].name}{DISTRICTS[sh.district].market ? ' (étal)' : ''}</button>
      {/each}
    </div>
  {/if}

  <nav class="tabs" aria-label="Sections">
    {#each tabs as t}
      <button class="tab" aria-current={game.tab === t.id ? 'page' : undefined} onclick={() => (game.tab = t.id)}>{t.label}</button>
    {/each}
  </nav>

  <main>
    {#if game.tab === 'jour'}
      <div class="day">
        <div><DayPanel {shop} /></div>
        <div><DayReport /></div>
      </div>
    {:else if game.tab === 'produits'}<ProductsTab />
    {:else if game.tab === 'stocks'}<StockTab {shop} />
    {:else if game.tab === 'equipe'}<TeamTab />
    {:else if game.tab === 'boutique'}<ShopTab {shop} />
    {:else if game.tab === 'finances'}<FinanceTab />
    {:else if game.tab === 'journal'}<JournalTab />
    {:else}<OptionsTab />{/if}
  </main>
</div>

<div class="actions" role="toolbar" aria-label="Faire avancer le temps">
  <button class="btn primary big" disabled={blocked} onclick={() => game.nextDay()}>Jour suivant</button>
  <button class="btn" disabled={blocked} onclick={() => game.advance('monday')}><span class="long">Jusqu’à lundi</span><span class="short">Lundi</span></button>
  <button class="btn" disabled={blocked} onclick={() => game.advance('month-end')}><span class="long">Jusqu’à la fin du mois</span><span class="short">Fin du mois</span></button>
  {#if blocked}<span class="muted">Une décision vous attend.</span>{/if}
</div>

<EventCard />
<Toasts />
<ConfirmDialog />

<style>
  .page { max-width: 1240px; margin: 0 auto; padding: 0 1rem 6rem; }
  .mission { margin: 0.75rem 0 0; font-size: 1.05rem; }
  .mission .muted { margin-right: 0.5rem; }
  .shops { margin-top: 0.75rem; }
  .tabs { display: flex; gap: 0.25rem; margin: 1rem 0; overflow-x: auto; border-bottom: 1px solid var(--line); scrollbar-width: thin; }
  .tab { appearance: none; border: 0; background: none; font: inherit; color: var(--ink-2); padding: 0.6rem 0.9rem; border-bottom: 3px solid transparent; cursor: pointer; white-space: nowrap; }
  .tab[aria-current='page'] { color: var(--facade); border-bottom-color: var(--gold); font-weight: 600; }
  .tab:focus-visible { outline: 2px solid var(--gold); outline-offset: -2px; }
  .day { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 1.25rem; align-items: start; }
  .day > div { display: grid; gap: 1rem; min-width: 0; }
  @media (max-width: 900px) { .day { grid-template-columns: minmax(0, 1fr); } }
  .actions { position: fixed; inset: auto 0 0 0; display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; justify-content: center; padding: 0.7rem 1rem calc(0.7rem + env(safe-area-inset-bottom)); background: color-mix(in srgb, var(--surface) 92%, transparent); backdrop-filter: blur(6px); border-top: 1px solid var(--line); z-index: 20; }
  .big { font-size: 1.05rem; padding-inline: 1.6rem; }
  .short { display: none; }
  @media (max-width: 600px) {
    .short { display: inline; }
    .actions { flex-wrap: nowrap; gap: 0.4rem; padding-inline: 0.6rem; }
    .actions .btn { padding-inline: 0.7rem; }
    .big { padding-inline: 1rem; }
    .long { display: none; }
    .actions .muted { display: none; }
  }
</style>
