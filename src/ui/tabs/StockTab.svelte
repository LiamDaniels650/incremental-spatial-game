<script lang="ts">
  import { formatMoney } from '../../core/format';
  import type { IngredientId, ProductId, Shop, SupplierId } from '../../core/types';
  import { INGREDIENTS, SUPPLIERS } from '../../content/ingredients';
  import { PRODUCTS } from '../../content/products';
  import { removeStandingOrder, setStandingOrder } from '../../systems/actions';
  import { canOrder, ingredientQty, orderCost, placeOrder, unitPrice } from '../../systems/inventory';
  import { displayQuality, lotQuality } from '../../systems/quality';
  import { dateOf } from '../../core/calendar';
  import { game } from '../game.svelte';
  import { qty } from '../labels';

  let { shop }: { shop: Shop | undefined } = $props();

  const s = $derived(game.state);
  const ingredientIds = Object.keys(INGREDIENTS) as IngredientId[];
  const suppliers = $derived((Object.keys(SUPPLIERS) as SupplierId[]).filter(id => SUPPLIERS[id].stage <= s.stage));
  let supplier = $state<SupplierId>('grossiste');
  let basket = $state<Partial<Record<IngredientId, number>>>({});
  const def = $derived(SUPPLIERS[supplier]);
  const cost = $derived(orderCost(s, supplier, basket));
  const ok = $derived(canOrder(s, supplier, basket));

  let soIngredient = $state<IngredientId>('farine');
  let soSupplier = $state<SupplierId>('grossiste');
  let soMin = $state(5);
  let soTarget = $state(20);

  const fmtDay = (d: number) => { const x = dateOf(d); return `${x.dayOfMonth}/${String(x.month).padStart(2, '0')}`; };

  function order() {
    if (game.dispatch(st => placeOrder(st, supplier, basket), 'Commande impossible.')) {
      game.toast(def.leadDays ? `Commande passée chez ${def.name}, livrée dans ${def.leadDays} jours.` : `Achat fait chez ${def.name}.`, 'good');
      basket = {};
    }
  }
  function why(): string {
    const n = Object.values(basket).filter(q => (q ?? 0) > 0).length;
    if (!n) return 'Indiquez des quantités.';
    if (cost < def.minimum) return `Minimum de commande : ${formatMoney(def.minimum)}.`;
    if (!ok) return 'Trésorerie insuffisante, même avec le découvert.';
    return '';
  }
</script>

<div class="cols">
  <section class="section" aria-labelledby="ing">
    <header><h2 id="ing">Ingrédients en réserve</h2></header>
    <table class="grid">
      <thead><tr><th>Ingrédient</th><th class="r">Quantité</th><th>Lots</th></tr></thead>
      <tbody>
        {#each ingredientIds as i}
          {@const lots = (s.ingredients[i] ?? []).filter(l => l.qty > 0)}
          <tr>
            <td>{INGREDIENTS[i].name}</td>
            <td class="r num" class:muted={!lots.length}>{qty(Math.round(ingredientQty(s, i) * 100) / 100, INGREDIENTS[i].unit)}</td>
            <td class="small">
              {#each lots as l}<span class="lot" class:warn={l.expires !== null && l.expires - s.day <= 1}>{qty(Math.round(l.qty * 100) / 100, INGREDIENTS[i].unit)} {l.tier !== 'standard' ? l.tier : ''}{l.expires !== null ? ` · jusqu’au ${fmtDay(l.expires)}` : ''}</span>{:else}<span class="muted">—</span>{/each}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>

  <div class="stack">
    <section class="section" aria-labelledby="ord">
      <header><h2 id="ord">Commander</h2></header>
      <div class="chips" role="group" aria-label="Fournisseur">
        {#each suppliers as id}<button class="chip" aria-pressed={supplier === id} onclick={() => { supplier = id; basket = {}; }}>{SUPPLIERS[id].name}</button>{/each}
      </div>
      <p class="muted small">Qualité {def.tier} · {def.leadDays ? `livré en ${def.leadDays} jours` : 'tout de suite, mais une heure de votre temps'} · minimum {formatMoney(def.minimum)}</p>
      <div class="basket">
        {#each def.ingredients as i}
          <label class="field">
            <span class="iname">{INGREDIENTS[i].name} <span class="muted small">{formatMoney(unitPrice(s, supplier, i))} / {INGREDIENTS[i].unit}</span></span>
            <input type="number" min="0" step="1" value={basket[i] ?? 0} oninput={e => (basket = { ...basket, [i]: Math.max(0, Number((e.currentTarget as HTMLInputElement).value) || 0) })} />
          </label>
        {/each}
      </div>
      <div class="total">
        <span>Total <strong class="num">{formatMoney(cost)}</strong></span>
        <button class="btn primary" disabled={!ok} onclick={order}>{def.leadDays ? 'Passer la commande' : 'Acheter'}</button>
      </div>
      {#if why()}<p class="muted small">{why()}</p>{/if}
    </section>

    <section class="section" aria-labelledby="pend">
      <header><h2 id="pend">Livraisons attendues</h2></header>
      {#if s.orders.length}
        <ul class="list">
          {#each s.orders as o}<li>{SUPPLIERS[o.supplier].name}, le {fmtDay(o.arrives)} : {Object.entries(o.items).map(([i, q]) => qty(q ?? 0, INGREDIENTS[i as IngredientId].unit) + ' de ' + INGREDIENTS[i as IngredientId].name.toLowerCase()).join(', ')} ({formatMoney(o.cost)})</li>{/each}
        </ul>
      {:else}<p class="muted">Aucune livraison en route.</p>{/if}
    </section>

    <section class="section" aria-labelledby="so">
      <header><h2 id="so">Commandes automatiques</h2><span class="muted small">Passées chaque matin quand la réserve tombe sous le seuil</span></header>
      {#if s.standingOrders.length}
        <ul class="list">
          {#each s.standingOrders as r}
            <li class="row">{INGREDIENTS[r.ingredient].name} : sous {r.min}, compléter jusqu’à {r.target} {INGREDIENTS[r.ingredient].unit} chez {SUPPLIERS[r.supplier].name} <button class="btn small" onclick={() => game.dispatch(st => removeStandingOrder(st, r.ingredient))}>Retirer</button></li>
          {/each}
        </ul>
      {/if}
      <div class="soform">
        <label class="field"><span>Ingrédient</span><select bind:value={soIngredient}>{#each ingredientIds as i}<option value={i}>{INGREDIENTS[i].name}</option>{/each}</select></label>
        <label class="field"><span>Chez</span><select bind:value={soSupplier}>{#each suppliers.filter(x => SUPPLIERS[x].ingredients.includes(soIngredient)) as id}<option value={id}>{SUPPLIERS[id].name}</option>{/each}</select></label>
        <label class="field"><span>Seuil</span><input type="number" min="0" bind:value={soMin} /></label>
        <label class="field"><span>Viser</span><input type="number" min="1" bind:value={soTarget} /></label>
        <button class="btn small" onclick={() => game.dispatch(st => setStandingOrder(st, { ingredient: soIngredient, supplier: soSupplier, min: soMin, target: soTarget }), 'Le niveau visé doit dépasser le seuil.')}>Ajouter</button>
      </div>
    </section>
  </div>
</div>

{#if shop}
  <section class="section" aria-labelledby="vit">
    <header><h2 id="vit">En vitrine</h2></header>
    {#if Object.values(shop.stock).some(l => (l ?? []).some(x => x.qty > 0))}
      <ul class="list">
        {#each Object.entries(shop.stock) as [p, lots]}
          {#each (lots ?? []).filter(l => l.qty > 0) as l}
            <li>{l.qty} × {PRODUCTS[p as ProductId].name.toLowerCase()}, fait{s.day - l.made === 1 ? ' hier' : ` il y a ${s.day - l.made} jours`}, qualité {displayQuality(lotQuality(shop, l.q, s.day - l.made))}/10</li>
          {/each}
        {/each}
      </ul>
    {:else}<p class="muted">Vitrine vide : tout est produit le matin même.</p>{/if}
  </section>
{/if}

<style>
  .cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1rem; align-items: start; margin-bottom: 1rem; }
  .stack { display: grid; gap: 1rem; }
  .stack .section + .section { margin-top: 0; }
  @media (max-width: 900px) { .cols { grid-template-columns: minmax(0, 1fr); } }
  .small { font-size: 0.82rem; }
  .lot { display: inline-block; margin: 0 0.4rem 0.2rem 0; padding: 0.05rem 0.4rem; border-radius: 999px; background: var(--surface-2); }
  .lot.warn { color: var(--brick); }
  .basket { display: grid; gap: 0.4rem; margin: 0.5rem 0; }
  .basket .field { justify-content: space-between; }
  .iname { flex: 1; }
  .total { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; padding-top: 0.5rem; border-top: 1px solid var(--line); }
  .list { margin: 0; padding-left: 1.1rem; display: grid; gap: 0.35rem; }
  .row { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; justify-content: space-between; }
  .soform { display: flex; flex-wrap: wrap; gap: 0.5rem 0.9rem; align-items: center; margin-top: 0.75rem; }
  select { min-height: 34px; border: 1px solid var(--line-strong); border-radius: var(--radius); background: var(--surface); color: inherit; font: inherit; padding: 0 0.4rem; }
</style>
