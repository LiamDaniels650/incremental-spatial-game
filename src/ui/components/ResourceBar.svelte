<script lang="ts">
  import { game } from '../game.svelte';
  import { RESOURCES, formatRate } from '../labels';
  import { formatNumber } from '../../core/format';
  import { RESOURCE_IDS, type ResourceId } from '../../core/types';
  import { hasResearch, isModuleUnlocked } from '../../systems/unlocks';

  const s = $derived(game.state);
  const r = $derived(game.rates);

  function visible(id: ResourceId): boolean {
    if (id === 'ore' || id === 'oxygen') return true;
    if (s.resources[id].gt(0) || s.stats.produced[id].gt(0)) return true;
    if (id === 'research') return isModuleUnlocked(s, 'lab');
    if (id === 'metal') return hasResearch(s, 'raffinage');
    return hasResearch(s, 'electronique');
  }
  const shown = $derived(RESOURCE_IDS.filter(visible));
  const energyLow = $derived(r.energyEff < 1);
  const crewLow = $derived(r.crewEff < 1);
  const noOxygen = $derived(s.resources.oxygen.lte(0));
</script>

<header class="readouts" aria-label="Ressources">
  {#each shown as id (id)}
    <div class="readout" class:alarm={id === 'oxygen' && noOxygen}>
      <span class="label"><span aria-hidden="true">{RESOURCES[id].icon}</span> {RESOURCES[id].name}</span>
      <span class="value">{formatNumber(s.resources[id])}</span>
      <span class="rate" class:neg={r.perSecond[id].lt(-0.05)}>{formatRate(r.perSecond[id])}</span>
    </div>
  {/each}
  <div class="readout" class:alarm={energyLow} title="Énergie produite / consommée">
    <span class="label"><span aria-hidden="true">⚡</span> Énergie</span>
    <span class="value">{formatNumber(r.energyProduced)} <small>/ {formatNumber(r.energyConsumed)}</small></span>
    <span class="rate" class:neg={energyLow}>{energyLow ? `réseau à ${Math.round(r.energyEff * 100)} %` : 'réseau stable'}</span>
  </div>
  <div class="readout" class:alarm={crewLow} title="Équipage logé / requis">
    <span class="label"><span aria-hidden="true">👩‍🚀</span> Équipage</span>
    <span class="value">{formatNumber(r.crewCapacity)} <small>/ {formatNumber(r.crewNeeded)}</small></span>
    <span class="rate" class:neg={crewLow}>{crewLow ? `postes pourvus à ${Math.round(r.crewEff * 100)} %` : 'tous les postes pourvus'}</span>
  </div>
</header>
{#if noOxygen && r.perSecond.oxygen.lte(0)}
  <p class="banner alarm" role="alert">Plus d'oxygène : la station tourne au ralenti. Construisez ou améliorez un recycleur.</p>
{/if}

<style>
  .readouts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
    gap: 1px;
    background: var(--seam);
    border: 1px solid var(--seam);
    border-radius: 6px;
    overflow: hidden;
  }
  .readout { background: var(--panel); padding: 0.5rem 0.75rem; display: grid; gap: 0.1rem; }
  .label { font-size: 0.8rem; color: var(--muted); }
  .value { font-family: var(--display); font-size: 1.35rem; font-weight: 600; color: var(--cream); font-variant-numeric: tabular-nums; }
  .value small { font-size: 0.85rem; color: var(--muted); font-weight: 500; }
  .rate { font-size: 0.8rem; color: var(--teal); font-variant-numeric: tabular-nums; }
  .rate.neg { color: var(--red); }
  .alarm { box-shadow: inset 3px 0 0 var(--red); }
  .banner { margin: 0.5rem 0 0; padding: 0.5rem 0.75rem; border-radius: 6px; background: color-mix(in srgb, var(--red) 18%, var(--panel)); }
</style>
