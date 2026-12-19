<script lang="ts">
  import { formatMoney } from '../../core/format';
  import type { DistrictId, EquipmentCategory, EquipmentId, MarketingId, Shop, Slot } from '../../core/types';
  import { DISTRICT_ORDER, DISTRICTS, RIVALS } from '../../content/districts';
  import { EQUIPMENT, MARKETING, RESALE_RATE } from '../../content/equipment';
  import { STAGE_RULES } from '../../content/finance';
  import { SEGMENTS } from '../../content/segments';
  import { buyEquipment, canBuyEquipment, toggleDay, toggleSlot } from '../../systems/actions';
  import { buyMarketing, canBuyMarketing } from '../../systems/marketing';
  import { canCreateCompany, canOpenLab, canOpenShop, createCompany, openLab, openShop, shopCost } from '../../systems/stages';
  import { game } from '../game.svelte';
  import { SLOT_NAMES, SLOT_TIMES, SLOTS, WEEKDAYS_SHORT } from '../labels';

  let { shop }: { shop: Shop | undefined } = $props();

  const s = $derived(game.state);
  const isStall = $derived(!!shop && !!DISTRICTS[shop.district].market);
  let where = $state<string | null>(null);
  const target = $derived(where === 'lab' && s.lab ? 'lab' : shop?.id ?? '');
  const targetEquip = $derived(target === 'lab' ? s.lab?.equipment : shop?.equipment);
  const CATEGORIES: [EquipmentCategory, string][] = [['four', 'Four'], ['petrin', 'Pétrin'], ['laminoir', 'Laminoir'], ['vitrine', 'Vitrine'], ['froid', 'Froid'], ['caisse', 'Caisse'], ['logiciel', 'Logiciel']];
  const byCat = (c: EquipmentCategory) => (Object.values(EQUIPMENT)).filter(e => e.category === c && e.price > 0);
  const marketing = Object.keys(MARKETING) as MarketingId[];
  const owned = (d: DistrictId) => s.shops.some(sh => sh.district === d);
  const lastRevenue = $derived(s.months[s.months.length - 1]?.revenue ?? 0);
  const shopDays = $derived(s.flags.boutique_jour === undefined ? 0 : s.day - s.flags.boutique_jour);
  const paid = $derived(s.staff.filter(e => e.salary > 0 && e.leavingDay === null).length);

  async function equip(id: EquipmentId) {
    const old = targetEquip?.[EQUIPMENT[id].category];
    const refund = old ? EQUIPMENT[old].price * RESALE_RATE : 0;
    const msg = `Acheter « ${EQUIPMENT[id].name} » pour ${formatMoney(EQUIPMENT[id].price)}${old ? ` ? L’ancien est revendu ${formatMoney(refund)}.` : ' ?'}`;
    if (await game.ask(msg, 'Acheter')) game.dispatch(st => buyEquipment(st, target, id), 'Achat impossible.');
  }
  async function open(d: DistrictId) {
    const first = s.stage === 1;
    if (await game.ask(`Ouvrir une boutique à ${DISTRICTS[d].name} ? Pas-de-porte et caution : ${formatMoney(shopCost(d))}, puis ${formatMoney(DISTRICTS[d].rent)} de loyer par mois.${first ? ' L’étal du marché ferme.' : ''}`, 'Signer le bail')) {
      if (game.dispatch(st => openShop(st, d), 'Ouverture impossible.')) game.shopId = `b-${d}`;
    }
  }
  async function company() {
    if (await game.ask(`Créer la société pour ${formatMoney(STAGE_RULES.companyCost)} ? Vous pourrez ouvrir jusqu’à ${STAGE_RULES.maxShops} boutiques et un laboratoire.`, 'Créer la société')) game.dispatch(createCompany);
  }
  async function lab() {
    if (await game.ask(`Ouvrir un laboratoire central pour ${formatMoney(STAGE_RULES.labPrice)} (loyer ${formatMoney(STAGE_RULES.labRent)} par mois) ? Toute la production s’y fait et des livreurs la portent aux boutiques.`, 'Ouvrir le laboratoire')) game.dispatch(openLab);
  }
</script>

{#if shop}
  <section class="section" aria-labelledby="ho">
    <header><h2 id="ho">Horaires, {DISTRICTS[shop.district].name}</h2></header>
    {#if isStall}
      <p>L’étal est monté les jours de marché : mercredi et samedi, le matin et le midi. Placier : 25 € par marché.</p>
    {:else}
      <div class="grid2">
        <div><h3>Créneaux</h3><div class="chips">{#each SLOTS as i}<button class="chip" aria-pressed={shop.slots[i]} onclick={() => game.dispatch(st => toggleSlot(st, shop!.id, i as Slot))}>{SLOT_NAMES[i]} <span class="muted small">{SLOT_TIMES[i]}</span></button>{/each}</div></div>
        <div><h3>Jours d’ouverture</h3><div class="chips">{#each WEEKDAYS_SHORT as d, i}<button class="chip" aria-pressed={shop.openDays[i]} onclick={() => game.dispatch(st => toggleDay(st, shop!.id, i))}>{d}</button>{/each}</div></div>
      </div>
    {/if}
  </section>

  <section class="section" aria-labelledby="eq">
    <header>
      <h2 id="eq">Équipement</h2>
      {#if s.lab}
        <div class="chips"><button class="chip" aria-pressed={target !== 'lab'} onclick={() => (where = null)}>{DISTRICTS[shop.district].name}</button><button class="chip" aria-pressed={target === 'lab'} onclick={() => (where = 'lab')}>Laboratoire</button></div>
      {/if}
    </header>
    <div class="equip">
      {#each CATEGORIES as [cat, label]}
        {@const items = byCat(cat)}
        {@const current = targetEquip?.[cat]}
        <div class="cat">
          <h3>{label} <span class="muted small">{current ? EQUIPMENT[current].name : 'aucun'}</span></h3>
          {#each items as e}
            <div class="item" class:have={current === e.id}>
              <div><strong>{e.name}</strong><div class="muted small">{e.description}</div></div>
              {#if current === e.id}<span class="good small">En place</span>
              {:else if s.stage < e.stage}<span class="muted small">Étape {e.stage}</span>
              {:else}<button class="btn small" disabled={!canBuyEquipment(s, target, e.id)} onclick={() => equip(e.id)}>{formatMoney(e.price)}</button>{/if}
            </div>
          {/each}
        </div>
      {/each}
    </div>
  </section>

  <section class="section" aria-labelledby="mk">
    <header><h2 id="mk">Se faire connaître</h2><span class="muted">Réputation de ce point de vente : {Math.round(shop.reputation)}/100</span></header>
    <ul class="cards">
      {#each marketing as id}
        {@const m = MARKETING[id]}
        {@const on = (id === 'panneau' && s.marketing.panneau.includes(shop.id)) || (id === 'reseaux' && s.marketing.reseaux) || (id === 'fidelite' && s.marketing.fidelite)}
        <li>
          <div><strong>{m.name}</strong><div class="muted small">{m.description}</div></div>
          {#if s.stage < m.stage}<span class="muted small">Étape {m.stage}</span>
          {:else if id === 'reseaux' || id === 'panneau'}
            <button class="btn small" aria-pressed={on} onclick={() => game.dispatch(st => buyMarketing(st, id, shop!.id), 'Impossible pour le moment.')}>{on ? 'Arrêter' : id === 'panneau' ? `Louer (${formatMoney(m.price)}/mois)` : 'Commencer'}</button>
          {:else if on}<span class="good small">Active</span>
          {:else}<button class="btn small" disabled={!canBuyMarketing(s, id, shop.id)} onclick={() => game.dispatch(st => buyMarketing(st, id, shop!.id), 'Impossible pour le moment.')}>{m.price ? formatMoney(m.price) : 'Lancer'}</button>{/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}

<section class="section" aria-labelledby="gr">
  <header><h2 id="gr">Grandir</h2><span class="muted">Le plan de la ville</span></header>

  {#if s.stage === 1}
    <p>Pour ouvrir une boutique : <strong class="num">{Math.min(s.stats.marketDays, STAGE_RULES.shopMarketDays)}/{STAGE_RULES.shopMarketDays}</strong> marchés rentables, et de quoi payer le pas-de-porte et trois mois de caution. Le prêt de création peut aider (onglet Finances).</p>
  {:else if s.stage === 2}
    <div class="req">
      <p>Pour créer la petite entreprise :</p>
      <ul>
        <li class:good={shopDays >= STAGE_RULES.companyShopDays}>Un premier exercice : {STAGE_RULES.companyShopDays} jours de boutique (actuel : {shopDays})</li>
        <li class:good={lastRevenue >= STAGE_RULES.companyRevenue}>{formatMoney(STAGE_RULES.companyRevenue)} de chiffre d’affaires sur le dernier mois (actuel : {formatMoney(lastRevenue)})</li>
        <li class:good={paid >= STAGE_RULES.companyEmployees}>{STAGE_RULES.companyEmployees} salariés (actuel : {paid})</li>
        <li class:good={s.cash >= STAGE_RULES.companyCost}>{formatMoney(STAGE_RULES.companyCost)} de frais de création</li>
      </ul>
      <button class="btn primary" disabled={!canCreateCompany(s)} onclick={company}>Créer la société</button>
    </div>
  {:else}
    <div class="req">
      <p>{s.shops.filter(sh => !DISTRICTS[sh.district].market).length}/{STAGE_RULES.maxShops} boutiques.
        {#if s.lab}Le laboratoire central tourne.{:else}Laboratoire central : {formatMoney(STAGE_RULES.labPrice)}.{/if}</p>
      {#if !s.lab}<button class="btn" disabled={!canOpenLab(s)} onclick={lab}>Ouvrir le laboratoire</button>{/if}
    </div>
  {/if}

  <div class="map">
    {#each DISTRICT_ORDER as d}
      {@const def = DISTRICTS[d]}
      {@const mine = owned(d)}
      <article class="tile" class:mine class:market={def.market}>
        <h3>{def.name}</h3>
        <p class="small">{def.description}</p>
        <p class="small muted">{Object.entries(def.visitors).map(([seg, n]) => `${SEGMENTS[seg as keyof typeof SEGMENTS].name.toLowerCase()} ${n}`).join(', ')}</p>
        <p class="small muted">Concurrence : {def.rivals.map(r => RIVALS[r].name).join(', ')}</p>
        {#if !def.market}<p class="small">Loyer <strong class="num">{formatMoney(def.rent)}</strong> · entrée <strong class="num">{formatMoney(shopCost(d))}</strong></p>{/if}
        {#if mine}<span class="badge">{def.market ? 'Votre étal' : 'Votre boutique'}</span>
        {:else if !def.market && s.stage !== 2}<button class="btn small" disabled={!canOpenShop(s, d)} onclick={() => open(d)}>Ouvrir ici</button>{/if}
      </article>
    {/each}
  </div>
</section>

<style>
  .small { font-size: 0.82rem; }
  h3 { font-size: 0.95rem; margin: 0 0 0.4rem; font-weight: 600; }
  .grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; }
  .equip { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 1rem 1.25rem; }
  .item { display: flex; justify-content: space-between; align-items: center; gap: 0.6rem; padding: 0.45rem 0; border-top: 1px solid var(--line); }
  .item.have strong { color: var(--sage); }
  .cards { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.6rem; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); }
  .cards li { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; padding: 0.7rem 0.8rem; border: 1px solid var(--line); border-radius: var(--radius); }
  .req ul { margin: 0.25rem 0 0.75rem; padding-left: 1.1rem; }
  .req li.good { color: var(--sage); }
  .map { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr)); gap: 0.75rem; margin-top: 1rem; }
  .tile { position: relative; padding: 0.8rem; border-radius: var(--radius); border: 1px solid var(--line); background: var(--surface-2); display: grid; gap: 0.35rem; align-content: start; }
  .tile p { margin: 0; }
  .tile.mine { border-color: var(--gold); box-shadow: inset 0 0 0 1px var(--gold); background: var(--surface); }
  .badge { justify-self: start; font-size: 0.8rem; padding: 0.1rem 0.5rem; border-radius: 999px; background: var(--gold); color: #fff; }
</style>
