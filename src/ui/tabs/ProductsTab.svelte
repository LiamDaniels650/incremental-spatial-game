<script lang="ts">
  import { formatMoney } from '../../core/format';
  import type { ProductId, TrainingId } from '../../core/types';
  import { INGREDIENTS } from '../../content/ingredients';
  import { PRODUCT_ORDER, PRODUCTS, TRAININGS } from '../../content/products';
  import { buyTraining, canBuyTraining, isUnlocked, setPrice, trainingPrice, unitCost } from '../../systems/actions';
  import { acceptContract } from '../../systems/contracts';
  import { baseQuality, displayQuality, tierOf } from '../../systems/quality';
  import { game } from '../game.svelte';

  const s = $derived(game.state);
  const shop = $derived(s.shops.find(sh => sh.id === s.founder.shopId) ?? s.shops[0]);
  const unlocked = $derived(PRODUCT_ORDER.filter(p => isUnlocked(s, p)));
  const locked = $derived(PRODUCT_ORDER.filter(p => !isUnlocked(s, p)));
  const trainings = Object.keys(TRAININGS) as TrainingId[];
  const TIER = { standard: 'standard', bio: 'bio', premium: 'premium' } as const;

  function quality(p: ProductId) {
    const craft = PRODUCTS[p].craft;
    return displayQuality(baseQuality(s, shop, p, s.founder.skills[craft].level));
  }
  function recipe(p: ProductId) {
    return Object.entries(PRODUCTS[p].recipe).map(([i, q]) => `${q} ${INGREDIENTS[i as keyof typeof INGREDIENTS].unit} ${INGREDIENTS[i as keyof typeof INGREDIENTS].name.toLowerCase()}`).join(', ');
  }
  function lockReason(p: ProductId) {
    const u = PRODUCTS[p].unlock;
    if (u.training) return `Formation « ${TRAININGS[u.training].name} »`;
    if (u.stage === 2) return 'À l’ouverture de la boutique';
    if (u.stage === 3) return 'Avec la petite entreprise';
    return '';
  }
  async function train(id: TrainingId) {
    if (await game.ask(`Suivre la formation « ${TRAININGS[id].name} » pour ${formatMoney(trainingPrice(s, id))} ?`, 'Payer la formation')) game.dispatch(st => buyTraining(st, id), 'Formation impossible.');
  }
</script>

<section class="section" aria-labelledby="pt">
  <header><h2 id="pt">Vos produits</h2><span class="muted">Qualité estimée avec votre niveau, au sortir du four</span></header>
  <div class="scroll-x">
    <table class="grid">
      <thead><tr><th>Produit</th><th>Recette</th><th class="r">Coût</th><th class="r">Prix</th><th class="r">Marge</th><th class="r">Qualité</th><th class="r">Garde</th></tr></thead>
      <tbody>
        {#each unlocked as p}
          {@const d = PRODUCTS[p]}
          {@const price = s.prices[p] ?? d.refPrice}
          {@const cost = unitCost(p)}
          <tr>
            <td><strong>{d.name}</strong>{#if d.onlyMonth}<div class="muted small">en janvier</div>{/if}{#if d.contractOnly}<div class="muted small">sur contrat</div>{/if}</td>
            <td class="small">{recipe(p)}<div class="muted">{d.minutes} min · {d.oven} pl. de four · ingrédients {TIER[tierOf(s, p)]}</div></td>
            <td class="r num">{formatMoney(cost)}</td>
            <td class="r">
              <label class="field"><span class="sr">Prix {d.name}</span><input type="number" min="0" step="0.05" value={price.toFixed(2)} onchange={e => game.dispatch(st => setPrice(st, p, Number((e.currentTarget as HTMLInputElement).value)))} /></label>
              <div class="muted small">marché {formatMoney(d.refPrice)}</div>
            </td>
            <td class="r num" class:bad={price < cost} class:good={price >= cost * 2}>{formatMoney(price - cost)}<div class="muted small">{price > 0 ? Math.round(((price - cost) / price) * 100) : 0} %</div></td>
            <td class="r num">{quality(p)}/10</td>
            <td class="r num">{d.shelfLife} j</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if locked.length}
    <p class="muted locked">À débloquer : {locked.map(p => `${PRODUCTS[p].name} (${lockReason(p)})`).join(' ; ')}.</p>
  {/if}
</section>

<section class="section" aria-labelledby="tt">
  <header><h2 id="tt">Formations</h2><span class="muted">Votre niveau en pâtisserie : {s.founder.skills.patisserie.level}</span></header>
  <ul class="cards">
    {#each trainings as id}
      {@const t = TRAININGS[id]}
      {@const done = s.trainings.includes(id)}
      <li class:done>
        <div><strong>{t.name}</strong><div class="muted small">Débloque : {PRODUCTS[t.product].name}. Niveau pâtisserie {t.level} requis.</div></div>
        {#if done}<span class="good">Acquise</span>
        {:else}<button class="btn small" disabled={!canBuyTraining(s, id)} onclick={() => train(id)}>Suivre ({formatMoney(trainingPrice(s, id))})</button>{/if}
      </li>
    {/each}
  </ul>
</section>

{#if s.stage >= 3}
  <section class="section" aria-labelledby="ct">
    <header><h2 id="ct">Contrats d’entreprise</h2><span class="muted">Livraisons quotidiennes prises sur le stock de la boutique principale</span></header>
    {#if s.contracts.length}
      <ul class="list">
        {#each s.contracts as c}<li><strong>{c.client}</strong> : {c.perDay} × {PRODUCTS[c.product].name.toLowerCase()} par jour à {formatMoney(c.price)},, encore {c.until - s.day} jours{c.schoolOnly ? ', jours d’école' : ''}. Pénalité par manque : {formatMoney(c.penalty)}.</li>{/each}
      </ul>
    {/if}
    {#each s.contractOffers as c}
      <div class="offer">
        <span><strong>{c.client}</strong> propose {c.perDay} × {PRODUCTS[c.product].name.toLowerCase()} par jour à {formatMoney(c.price)} pendant {c.until - s.day} jours.</span>
        <button class="btn small primary" onclick={() => game.dispatch(st => acceptContract(st, c.id))}>Signer</button>
      </div>
    {:else}
      {#if !s.contracts.length}<p class="muted">Pas d’offre ce mois-ci. De nouvelles propositions arrivent chaque début de mois.</p>{/if}
    {/each}
  </section>
{/if}

<style>
  .small { font-size: 0.82rem; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .locked { margin-top: 0.75rem; }
  .cards { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.6rem; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); }
  .cards li { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; padding: 0.7rem 0.8rem; border: 1px solid var(--line); border-radius: var(--radius); }
  .cards li.done { background: var(--surface-2); }
  .list { margin: 0 0 0.75rem; padding-left: 1.1rem; display: grid; gap: 0.35rem; }
  .offer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.5rem; padding: 0.6rem 0; border-top: 1px solid var(--line); }
</style>
