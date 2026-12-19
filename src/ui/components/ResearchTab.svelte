<script lang="ts">
  import { game } from '../game.svelte';
  import { RESEARCH } from '../../content/research';
  import type { ResearchDef } from '../../content/types';
  import { canAfford } from '../../systems/grid';
  import { buyResearch, canResearch, researchCost, researchDef, researchStatus } from '../../systems/research';
  import { era } from '../../systems/unlocks';
  import { formatCost } from '../labels';

  const s = $derived(game.state);
  const visibleEras = $derived(era(s) >= 2 ? [1, 2] : [1]);
  let showDone = $state(false);

  function group(e: number) {
    const list = RESEARCH.filter(r => r.era === e);
    const order = { available: 0, locked: 1, done: 2 } as const;
    return [...list].sort((a, b) => order[researchStatus(s, a.id)] - order[researchStatus(s, b.id)]);
  }
  function missing(r: ResearchDef) {
    return r.requires.filter(q => researchStatus(s, q) !== 'done').map(q => researchDef(q).name).join(', ');
  }
  const doneCount = $derived(s.research.length);
</script>

<section class="research">
  <div class="head">
    <h2>Recherche</h2>
    <label class="toggle"><input type="checkbox" bind:checked={showDone} /> Afficher les {doneCount} recherches acquises</label>
  </div>
  {#if era(s) < 2}
    <p class="muted">Les recherches de l'ère 2 apparaîtront après « Plans de la station ».</p>
  {/if}
  {#each visibleEras as e (e)}
    <h3>{e === 1 ? 'Ère 1 : Avant-poste' : 'Ère 2 : Station'}</h3>
    <ul>
      {#each group(e) as r (r.id)}
        {@const status = researchStatus(s, r.id)}
        {#if status !== 'done' || showDone}
          {@const cost = researchCost(s, r.id)}
          <li class={status}>
            <div class="grow">
              <strong>{r.name}</strong>
              <p class="small">{r.description}</p>
              {#if status === 'locked'}<p class="small muted">Nécessite : {missing(r)}</p>{/if}
              {#if status !== 'done'}<p class="small" class:short={!canAfford(s, cost)}>Coût : {formatCost(cost)}</p>{/if}
            </div>
            {#if status === 'done'}
              <span class="done" aria-label="Acquise">✓</span>
            {:else}
              <button class="act" disabled={!canResearch(s, r.id)} onclick={() => game.dispatch(st => buyResearch(st, r.id))}>Rechercher</button>
            {/if}
          </li>
        {/if}
      {/each}
    </ul>
  {/each}
</section>

<style>
  .research { background: var(--panel); border: 1px solid var(--seam); border-radius: 8px; padding: 1rem; }
  .head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; }
  h2 { font-family: var(--display); margin: 0; font-size: 1.15rem; }
  h3 { font-family: var(--display); font-size: 1rem; margin: 1.2rem 0 0.4rem; color: var(--amber); }
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 0.5rem; }
  li { display: flex; gap: 0.6rem; align-items: center; padding: 0.6rem 0.75rem; border: 1px solid var(--seam); border-radius: 6px; background: var(--panel-2); }
  li.locked { opacity: 0.6; }
  li.done { opacity: 0.7; background: transparent; }
  .grow { flex: 1; min-width: 0; }
  .grow p { margin: 0.15rem 0; }
  .small { font-size: 0.85rem; }
  .muted { color: var(--muted); }
  .short { color: var(--red); }
  .done { color: var(--teal); font-size: 1.3rem; }
  .toggle { font-size: 0.85rem; color: var(--muted); display: flex; align-items: center; gap: 0.4rem; min-height: 44px; }
  .act { min-height: 44px; padding: 0.4rem 0.8rem; border: none; border-radius: 6px; background: var(--amber); color: var(--ink); font: inherit; font-weight: 600; cursor: pointer; }
  .act:disabled { background: var(--seam-strong); color: var(--muted); cursor: not-allowed; }
</style>
