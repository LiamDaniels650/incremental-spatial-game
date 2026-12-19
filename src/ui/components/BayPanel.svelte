<script lang="ts">
  import { game } from '../game.svelte';
  import { MODULES, BUILDABLE_ORDER } from '../../content/modules';
  import { SYNERGIES } from '../../content/synergies';
  import type { Output } from '../../content/types';
  import { formatNumber } from '../../core/format';
  import type { ModuleId, ResourceId } from '../../core/types';
  import { build, bulkCost, canAfford, canBuild, demolish, isEdge, levelCost, maxAffordable, upgrade } from '../../systems/grid';
  import { synergyAt } from '../../systems/modifiers';
  import { era, isModuleUnlocked } from '../../systems/unlocks';
  import { RESOURCES, formatCost } from '../labels';

  const s = $derived(game.state);
  const index = $derived(game.selected);
  const bay = $derived(index === null ? null : s.grid.bays[index] ?? null);
  const def = $derived(bay ? MODULES[bay.module] : null);

  const OUTPUT_NAMES: Record<Output, string> = { ore: 'minerai', oxygen: 'oxygène', research: 'données', metal: 'métal', components: 'composants', energy: 'énergie', crew: 'équipage' };

  function perLevel(id: ModuleId): string {
    const m = MODULES[id];
    const prod = Object.entries(m.produces).map(([k, v]) => `+${v} ${OUTPUT_NAMES[k as Output]}${k === 'energy' || k === 'crew' ? '' : '/s'}`);
    const cons = Object.entries(m.consumes).map(([k, v]) => `−${v} ${OUTPUT_NAMES[k as Output]}${k === 'energy' ? '' : '/s'}`);
    const crew = m.crew ? [`${m.crew} poste${m.crew > 1 ? 's' : ''}`] : [];
    return [...prod, ...cons, ...crew].join(', ') || 'aucune production directe';
  }

  const buildable = $derived(BUILDABLE_ORDER.filter(id => isModuleUnlocked(s, id)));

  const amount = $derived(s.settings.buyAmount);
  const affordable = $derived(index !== null && bay ? maxAffordable(s, index) : 0);
  const count = $derived(amount === 'max' ? Math.max(1, affordable) : amount);
  const upgradeCost = $derived(bay ? bulkCost(s, bay.module, bay.level, count) : {});
  const canUpgrade = $derived(bay && def && !def.fixed ? canAfford(s, upgradeCost) : false);
  const rates = $derived(index === null ? null : game.rates.bays.find(b => b.index === index) ?? null);
  const synergy = $derived(index !== null && bay ? synergyAt(s, index) : null);

  const efficiency = $derived(def
    ? (def.consumes.energy ? game.rates.energyEff : 1) * (def.crew ? game.rates.crewEff : 1) * (def.oxygenImmune ? 1 : game.rates.oxygenEff)
    : 1);

  function synergyLabel(id: string) { return SYNERGIES.find(x => x.id === id)?.label ?? id; }

  function setAmount(a: 1 | 10 | 'max') {
    game.dispatch(st => ({ ...st, settings: { ...st.settings, buyAmount: a } }));
  }

  async function doDemolish() {
    if (index === null || !def) return;
    const i = index;
    if (await game.ask(`Démolir ${def.name} niveau ${bay!.level} ? Aucun remboursement.`, 'Démolir')) game.dispatch(st => demolish(st, i));
  }
</script>

<aside class="panel" id="bay-panel" aria-live="polite">
  {#if index === null}
    <h2>Plan de la station</h2>
    <p class="muted">Touchez une baie vide pour y construire un module, ou un module pour l'améliorer.</p>
  {:else if !bay}
    <h2>Baie vide</h2>
    <ul class="catalog">
      {#each buildable as id (id)}
        {@const m = MODULES[id]}
        {@const cost = levelCost(s, id, 0)}
        {@const edgeBlocked = m.edgeOnly && !isEdge(s.grid.size, index)}
        <li>
          <div class="row">
            <span class="icon" aria-hidden="true">{m.icon}</span>
            <div class="grow">
              <strong>{m.name}</strong>
              <p class="muted small">{m.description}</p>
              <p class="small">Par niveau : {perLevel(id)}</p>
              <p class="small cost" class:short={!canAfford(s, cost)}>Coût : {formatCost(cost)}</p>
              {#if edgeBlocked}<p class="small warn">Uniquement en bordure de grille.</p>{/if}
            </div>
            <button class="act" disabled={!canBuild(s, index, id)} onclick={() => game.dispatch(st => build(st, index, id))}>Construire</button>
          </div>
        </li>
      {/each}
    </ul>
  {:else if def}
    <h2><span aria-hidden="true">{def.icon}</span> {def.name} <span class="lvl">niv. {bay.level}</span></h2>
    <p class="muted">{def.description}</p>
    {#if bay.disabledUntil > s.clock}
      <p class="warn">Hors service encore {Math.ceil(bay.disabledUntil - s.clock)} s.</p>
    {/if}
    <dl class="stats">
      {#if rates}
        {#each Object.entries(rates.output) as [k, v] (k)}
          <dt>{k === 'crew' ? 'Loge' : 'Produit'}</dt><dd>{formatNumber(v!)} {OUTPUT_NAMES[k as Output]}{k === 'energy' || k === 'crew' ? '' : '/s'}</dd>
        {/each}
        {#each Object.entries(rates.input) as [k, v] (k)}
          <dt>Consomme</dt><dd>{formatNumber(v!)} {OUTPUT_NAMES[k as Output]}{k === 'energy' ? '' : '/s'}</dd>
        {/each}
        {#if def.crew}<dt>Postes</dt><dd>{def.crew * bay.level}</dd>{/if}
        {#if !def.fixed && (def.consumes.energy || def.crew)}
          <dt>Rendement</dt><dd class:warn={efficiency < 1}>{Math.round(efficiency * 100)} %</dd>
        {/if}
      {/if}
    </dl>

    {#if synergy && synergy.sources.length}
      <h3>Voisinage ×{synergy.multiplier.toFixed(2)}</h3>
      <ul class="small synergies">
        {#each synergy.sources as src (src.synergyId + src.from)}
          <li class:bad={src.bonus < 0}>{synergyLabel(src.synergyId)} : {src.bonus > 0 ? '+' : ''}{Math.round(src.bonus * 100)} %</li>
        {/each}
      </ul>
    {:else if era(s) >= 2 && !def.fixed}
      <p class="small muted">Aucune liaison de voisinage. Certains modules se renforcent quand ils sont côte à côte.</p>
    {/if}

    {#if !def.fixed}
      <div class="amounts" role="group" aria-label="Quantité">
        {#each [1, 10, 'max'] as const as a (a)}
          <button class="seg" class:on={amount === a} onclick={() => setAmount(a)}>{a === 'max' ? 'Max' : `×${a}`}</button>
        {/each}
      </div>
      <button class="act wide" disabled={!canUpgrade} onclick={() => game.dispatch(st => upgrade(st, index, amount))}>
        Améliorer de {count} niveau{count > 1 ? 'x' : ''}
        <span class="small">{formatCost(upgradeCost)}</span>
      </button>
      <div class="secondary">
        {#if era(s) >= 2}
          <button class="ghost" onclick={() => (game.swapFrom = index)}>Déplacer</button>
        {/if}
        <button class="ghost danger" onclick={doDemolish}>Démolir</button>
      </div>
    {/if}
  {/if}
</aside>

<style>
  .panel { background: var(--panel); border: 1px solid var(--seam); border-radius: 8px; padding: 1rem; }
  h2 { font-family: var(--display); font-size: 1.15rem; margin: 0 0 0.4rem; }
  h3 { font-family: var(--display); font-size: 0.95rem; margin: 1rem 0 0.3rem; }
  .lvl { color: var(--amber); }
  .muted { color: var(--muted); }
  .small { font-size: 0.85rem; margin: 0.15rem 0; }
  .warn { color: var(--red); }
  .cost.short { color: var(--red); }
  .catalog { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.5rem; max-height: 60vh; overflow: auto; }
  .catalog li { border-top: 1px solid var(--seam); padding-top: 0.5rem; }
  .row { display: flex; gap: 0.6rem; align-items: flex-start; }
  .icon { font-size: 1.5rem; }
  .grow { flex: 1; min-width: 0; }
  .grow p { margin: 0.1rem 0; }
  .stats { display: grid; grid-template-columns: auto 1fr; gap: 0.2rem 0.8rem; margin: 0.6rem 0; font-variant-numeric: tabular-nums; }
  dt { color: var(--muted); }
  dd { margin: 0; }
  .synergies { padding-left: 1.1rem; margin: 0; color: var(--teal); }
  .synergies .bad { color: var(--red); }
  .amounts { display: flex; margin: 1rem 0 0.5rem; border: 1px solid var(--seam-strong); border-radius: 6px; overflow: hidden; width: fit-content; }
  .seg { min-height: 44px; min-width: 3.5rem; background: transparent; color: var(--cream); border: none; font: inherit; cursor: pointer; }
  .seg + .seg { border-left: 1px solid var(--seam-strong); }
  .seg.on { background: var(--amber); color: var(--ink); font-weight: 600; }
  .act { min-height: 44px; padding: 0.4rem 0.9rem; border: none; border-radius: 6px; background: var(--amber); color: var(--ink); font: inherit; font-weight: 600; cursor: pointer; }
  .act:disabled { background: var(--seam-strong); color: var(--muted); cursor: not-allowed; }
  .act.wide { width: 100%; display: grid; gap: 0.1rem; }
  .secondary { display: flex; gap: 0.5rem; margin-top: 0.6rem; }
  .ghost { min-height: 44px; padding: 0.4rem 0.9rem; background: transparent; color: var(--cream); border: 1px solid var(--seam-strong); border-radius: 6px; font: inherit; cursor: pointer; }
  .ghost.danger { color: var(--red); border-color: color-mix(in srgb, var(--red) 50%, transparent); }
</style>
