<script lang="ts">
  import { dateOf } from '../../core/calendar';
  import { formatMoney } from '../../core/format';
  import type { ProductId, Shop, Slot } from '../../core/types';
  import { DISTRICTS } from '../../content/districts';
  import { INGREDIENTS, SUPPLIERS } from '../../content/ingredients';
  import { PRODUCT_ORDER, PRODUCTS } from '../../content/products';
  import { buyForPlan, isUnlocked, missingForPlan, setFounderHours, setPlan, setPrice, toggleSlot, unitCost } from '../../systems/actions';
  import { sellable } from '../../systems/customers';
  import { founderHours } from '../../systems/founder';
  import { orderCost } from '../../systems/inventory';
  import { acceptOrder, declineOrder } from '../../systems/orders';
  import { ovenCapacity, place } from '../../systems/production';
  import { productQty } from '../../systems/inventory';
  import { suggestedPlan } from '../../systems/day';
  import { game } from '../game.svelte';
  import { qty, SLOT_NAMES, SLOT_TIMES, SLOTS } from '../labels';

  let { shop }: { shop: Shop | undefined } = $props();

  const s = $derived(game.state);
  const planTarget = $derived(s.lab ? 'lab' : shop?.id ?? '');
  const plan = $derived(s.lab ? s.lab.plan : shop?.plan ?? {});
  const products = $derived(PRODUCT_ORDER.filter(p => isUnlocked(s, p) && !PRODUCTS[p].contractOnly));
  const missing = $derived(missingForPlan(s));
  const missingIds = $derived(Object.keys(missing) as (keyof typeof INGREDIENTS)[]);
  const superCost = $derived(orderCost(s, 'supermarche', missing));
  const hours = $derived(founderHours(s));
  const auto = $derived(s.founder.hours === 'auto');
  const where = $derived(place(s, planTarget));
  const ovenNeed = $derived(Object.entries(plan).reduce((a, [p, q]) => a + (q ?? 0) * PRODUCTS[p as ProductId].oven, 0));
  const ovenHave = $derived(where ? ovenCapacity(s, planTarget, where) : 0);
  const isStall = $derived(!!shop && !!DISTRICTS[shop.district].market);
  const suggestion = $derived(shop && (shop.equipment.logiciel || shop.managerId) ? suggestedPlan(s, shop.id) : null);
  const tomorrowIsToday = $derived(dateOf(s.day));

  function num(e: Event) { return Number((e.currentTarget as HTMLInputElement).value); }
  function setHours(key: 'production' | 'sales' | 'admin', v: number) {
    const h = s.founder.hours === 'auto' ? { ...hours } : { ...s.founder.hours };
    h[key] = v;
    game.dispatch(st => setFounderHours(st, h));
  }
  function applySuggestion() {
    if (!suggestion || !shop) return;
    game.dispatch(st => Object.entries(suggestion).reduce((acc, [p, q]) => setPlan(acc, shop!.id, p as ProductId, q ?? 0), st));
  }
</script>

<section class="section" aria-labelledby="plan-title">
  <header>
    <h2 id="plan-title">Plan du jour{s.lab ? ' au laboratoire' : ''}</h2>
    <span class="muted">Fabriqué le matin, vendu dans la journée</span>
  </header>

  <div class="scroll-x">
    <table class="grid plan">
      <thead>
        <tr><th>Produit</th><th class="r">En vitrine</th><th class="r">À produire</th><th class="r">Prix</th><th class="r">Marge</th></tr>
      </thead>
      <tbody>
        {#each products as p}
          {@const def = PRODUCTS[p]}
          {@const price = s.prices[p] ?? def.refPrice}
          {@const cost = unitCost(p)}
          <tr class:off={!sellable(s, p)}>
            <td>
              <span class="pname">{def.name}</span>
              {#if !sellable(s, p)}<span class="muted small">vendu en janvier seulement</span>{/if}
            </td>
            <td class="r num" data-label="En vitrine">{shop ? productQty(shop, p) : 0}</td>
            <td class="r" data-label="À produire">
              <label class="field"><span class="sr">Quantité de {def.plural} à produire</span>
                <input type="number" min="0" step="5" value={plan[p] ?? 0} onchange={e => game.dispatch(st => setPlan(st, planTarget, p, num(e)))} />
              </label>
            </td>
            <td class="r" data-label="Prix">
              <label class="field"><span class="sr">Prix de vente {def.name}</span>
                <input type="number" min="0" step="0.05" value={price.toFixed(2)} onchange={e => game.dispatch(st => setPrice(st, p, num(e)))} /> €
              </label>
              <div class="muted small">marché {formatMoney(def.refPrice)}</div>
            </td>
            <td class="r num" data-label="Marge" class:bad={price < cost}>{formatMoney(price - cost)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="capacity">
    <span>Four : <strong class="num" class:bad={ovenNeed > ovenHave}>{Math.round(ovenNeed)}</strong> / <span class="num">{Math.round(ovenHave)}</span> places</span>
    {#if suggestion}<button class="btn small" onclick={applySuggestion}>Reprendre le plan suggéré</button>{/if}
  </div>

  {#if missingIds.length}
    <div class="missing">
      <p><strong>Il manque pour ce plan :</strong> {missingIds.map(i => `${qty(missing[i] ?? 0, INGREDIENTS[i].unit)} de ${INGREDIENTS[i].name.toLowerCase()}`).join(', ')}.</p>
      <div class="buy">
        <button class="btn primary small" onclick={() => game.dispatch(st => buyForPlan(st, 'supermarche'), 'Achat impossible : trésorerie insuffisante.')}>Acheter au supermarché ({formatMoney(superCost)}, tout de suite, 1 h de votre temps)</button>
        <button class="btn small" onclick={() => game.dispatch(st => buyForPlan(st, 'grossiste'), 'Commande impossible au grossiste.')}>Commander au grossiste (moins cher, livré dans {SUPPLIERS.grossiste.leadDays} jours, {formatMoney(SUPPLIERS.grossiste.minimum)} minimum)</button>
      </div>
    </div>
  {:else if Object.values(plan).some(q => (q ?? 0) > 0)}
    <p class="ok good">Ingrédients suffisants pour ce plan.</p>
  {/if}
</section>

{#if shop}
  <section class="section" aria-labelledby="open-title">
    <header><h2 id="open-title">Ouverture</h2></header>
    {#if isStall}
      <p>L’étal est monté le mercredi et le samedi, le matin et le midi. Aujourd’hui : <strong>{shop.openDays[tomorrowIsToday.weekday] ? 'jour de marché' : 'pas de marché'}</strong>.</p>
    {:else}
      <div class="chips">
        {#each SLOTS as i}
          <button class="chip" aria-pressed={shop.slots[i]} onclick={() => game.dispatch(st => toggleSlot(st, shop!.id, i as Slot))}>{SLOT_NAMES[i]} <span class="muted small">{SLOT_TIMES[i]}</span></button>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<section class="section" aria-labelledby="hours-title">
  <header>
    <h2 id="hours-title">Vos heures aujourd’hui</h2>
    <label class="field"><input type="checkbox" checked={auto} onchange={e => game.dispatch(st => setFounderHours(st, (e.currentTarget as HTMLInputElement).checked ? 'auto' : founderHours(st)))} /> Répartition automatique</label>
  </header>
  <div class="hours">
    {#each [['production', 'Production'], ['sales', 'Vente'], ['admin', 'Gestion']] as [k, label]}
      <label class="field">
        <span>{label}</span>
        <input type="number" min="0" max="14" step="0.5" value={hours[k as 'production']} disabled={auto} onchange={e => setHours(k as 'production', num(e))} /> h
      </label>
    {/each}
    <span class="muted">Total {(hours.production + hours.sales + hours.admin).toFixed(1)} h sur 14. Au-delà de 6 h, l’énergie baisse.</span>
  </div>
</section>

{#if s.orderOffers.length || s.customerOrders.length}
  <section class="section" aria-labelledby="orders-title">
    <header><h2 id="orders-title">Commandes de clients</h2></header>
    <ul class="orders">
      {#each s.orderOffers as o}
        <li>
          <span><strong>{o.client}</strong> veut {o.qty} {o.qty > 1 ? PRODUCTS[o.product].plural : PRODUCTS[o.product].name.toLowerCase()} pour le jour {o.due - s.day === 1 ? 'de demain' : `+${o.due - s.day}`}, à {formatMoney(o.price)} pièce ({formatMoney(o.qty * o.price)}).</span>
          <span class="act"><button class="btn small primary" onclick={() => game.dispatch(st => acceptOrder(st, o.id))}>Accepter</button><button class="btn small" onclick={() => game.dispatch(st => declineOrder(st, o.id))}>Refuser</button></span>
        </li>
      {/each}
      {#each s.customerOrders as o}
        <li><span>À préparer : {o.qty} × {PRODUCTS[o.product].name.toLowerCase()} pour {o.client}, retrait {o.due === s.day ? 'aujourd’hui' : `dans ${o.due - s.day} j`}{o.wedding ? ' (mariage)' : ''}.</span></li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .pname { font-weight: 500; display: block; }
  .small { font-size: 0.8rem; }
  tr.off td { opacity: 0.6; }
  .capacity { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; margin-top: 0.75rem; }
  .missing { margin-top: 0.75rem; padding: 0.75rem; border-left: 3px solid var(--brick); background: var(--surface-2); display: grid; gap: 0.6rem; }
  .buy { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .ok { margin-top: 0.75rem; }
  .hours { display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; align-items: center; }
  .orders { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.6rem; }
  .orders li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem; align-items: center; }
  .act { display: flex; gap: 0.4rem; }
  @media (max-width: 560px) {
    .plan thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    .plan, .plan tbody { display: block; }
    .plan tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.35rem 0.75rem; padding: 0.6rem 0; border-bottom: 1px solid var(--line); }
    .plan td { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0; border: 0; }
    .plan td:first-child { grid-column: 1 / -1; }
    .plan td[data-label]::before { content: attr(data-label); color: var(--muted); font-size: 0.85rem; }
    .plan td[data-label='Prix'] { flex-wrap: wrap; }
    .plan td[data-label='Prix'] .muted { display: none; }
  }
</style>
