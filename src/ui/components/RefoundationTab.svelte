<script lang="ts">
  import { game } from '../game.svelte';
  import { UPGRADES } from '../../content/upgrades';
  import { formatNumber } from '../../core/format';
  import { buyUpgrade, canBuyUpgrade, canRefound, nextRefoundationUnlock, plansGain, refound, unlockAtNextRefoundation, upgradeCost, upgradeLevel } from '../../systems/refoundation';
  import { hasResearch } from '../../systems/unlocks';

  const s = $derived(game.state);
  const gain = $derived(plansGain(s));
  const bonusNow = $derived(s.prestige.plansEver.mul(2));
  const bonusAfter = $derived(s.prestige.plansEver.add(gain).mul(2));
  const unlockNext = $derived(unlockAtNextRefoundation(s));
  const unlockLater = $derived(nextRefoundationUnlock(s));

  async function doRefound() {
    const msg = `Refonder la station ? Vous gagnez ${formatNumber(gain)} plans. Ressources, modules et recherches repartent de zéro ; plans, améliorations, missions et succès sont conservés.`;
    if (!(await game.ask(msg, 'Refonder'))) return;
    game.dispatch(st => refound(st, Date.now()));
    game.selected = null;
    game.tab = 'base';
    game.toast(`Station refondée. Refondation n° ${game.state.prestige.refoundations}.`, 'era');
  }
</script>

<div class="refound">
  <section class="card">
    <h2>Refondation de la station</h2>
    <p>Démonter la station pour la reconstruire mieux. Le métal raffiné depuis la dernière refondation se transforme en plans.</p>
    <dl>
      <dt>Plans disponibles</dt><dd>{formatNumber(s.prestige.plans)}</dd>
      <dt>Plans gagnés en refondant maintenant</dt><dd class="big">{formatNumber(gain)}</dd>
      <dt>Bonus permanent de production</dt><dd>+{formatNumber(bonusNow)} % → +{formatNumber(bonusAfter)} %</dd>
      <dt>Métal raffiné depuis la refondation</dt><dd>{formatNumber(s.stats.producedRun.metal)}</dd>
    </dl>
    {#if unlockNext}
      <p class="unlock">Cette refondation débloque : {unlockNext}</p>
    {:else if unlockLater}
      <p class="small muted">Prochaine nouveauté : {unlockLater}</p>
    {/if}
    {#if !hasResearch(s, 'ere_station')}
      <p class="small muted">Disponible après la recherche « Plans de la station ».</p>
    {:else if gain.lt(1)}
      <p class="small muted">Raffinez davantage de métal pour gagner au moins un plan (environ 32 000 métal).</p>
    {/if}
    <button class="act" disabled={!canRefound(s)} onclick={doRefound}>Refonder la station</button>
  </section>

  <section class="card">
    <h2>Améliorations permanentes</h2>
    <ul>
      {#each UPGRADES as u (u.id)}
        {@const level = upgradeLevel(s, u.id)}
        {@const maxed = level >= u.maxLevel}
        <li>
          <div class="grow">
            <strong>{u.name}{u.maxLevel === Infinity ? ` (niv. ${level})` : ''}</strong>
            <p class="small">{u.description}</p>
            {#if !maxed}<p class="small" class:short={s.prestige.plans.lt(upgradeCost(s, u.id))}>Coût : {upgradeCost(s, u.id)} plans</p>{/if}
          </div>
          {#if maxed}
            <span class="done" aria-label="Acquise">✓</span>
          {:else}
            <button class="act" disabled={!canBuyUpgrade(s, u.id)} onclick={() => game.dispatch(st => buyUpgrade(st, u.id))}>Acheter</button>
          {/if}
        </li>
      {/each}
    </ul>
  </section>
</div>

<style>
  .refound { display: grid; gap: 0.75rem; }
  .card { background: var(--panel); border: 1px solid var(--seam); border-radius: 8px; padding: 1rem; }
  h2 { font-family: var(--display); margin: 0 0 0.4rem; font-size: 1.15rem; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 0.3rem 1rem; margin: 0.6rem 0; font-variant-numeric: tabular-nums; }
  dt { color: var(--muted); }
  dd { margin: 0; }
  .big { font-family: var(--display); font-size: 1.3rem; color: var(--amber); }
  .unlock { color: var(--teal); }
  .small { font-size: 0.85rem; margin: 0.2rem 0; }
  .muted { color: var(--muted); }
  .short { color: var(--red); }
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 0.5rem; }
  li { display: flex; gap: 0.6rem; align-items: center; padding: 0.6rem 0.75rem; border: 1px solid var(--seam); border-radius: 6px; background: var(--panel-2); }
  .grow { flex: 1; min-width: 0; }
  .done { color: var(--teal); font-size: 1.3rem; }
  .act { min-height: 44px; padding: 0.4rem 0.9rem; border: none; border-radius: 6px; background: var(--amber); color: var(--ink); font: inherit; font-weight: 600; cursor: pointer; }
  .act:disabled { background: var(--seam-strong); color: var(--muted); cursor: not-allowed; }
  @media (max-width: 700px) { dl { grid-template-columns: 1fr; } }
</style>
