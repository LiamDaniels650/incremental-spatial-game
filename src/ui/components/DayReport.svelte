<script lang="ts">
  import { formatDate, formatMoney } from '../../core/format';
  import { PRODUCTS } from '../../content/products';
  import type { ProductId } from '../../core/types';
  import { displayQuality } from '../../systems/quality';
  import { game } from '../game.svelte';
  import { LIMITS, WEATHER } from '../labels';

  const r = $derived(game.lastReport);
  const many = $derived(game.reports.length > 1 ? game.reports : []);
  const sum = (k: 'revenue' | 'result') => many.reduce((a, x) => a + x[k], 0);
  const shopName = (id: string) => (id === 'marche' ? 'Étal du marché' : game.state.shops.find(s => s.id === id)?.district ?? id);
</script>

<section class="section report" aria-labelledby="report-title">
  <header>
    <h2 id="report-title">{r ? `Bilan du ${formatDate(r.day)}` : 'Bilan de la journée'}</h2>
    {#if r}<span class="muted">{WEATHER[r.weather] ?? r.weather}</span>{/if}
  </header>

  {#if !r}
    <p class="muted">Préparez votre plan de production, achetez vos ingrédients, puis passez au jour suivant. Le bilan s’affichera ici.</p>
  {:else}
    {#if many.length}
      <p class="period">Sur {many.length} jours : chiffre d’affaires <strong class="num">{formatMoney(sum('revenue'))}</strong>, résultat <strong class="num" class:good={sum('result') >= 0} class:bad={sum('result') < 0}>{formatMoney(sum('result'))}</strong>.</p>
    {/if}
    <div class="figures">
      <div><span class="label">Chiffre d’affaires</span><span class="big num">{formatMoney(r.revenue)}</span></div>
      <div><span class="label">Résultat du jour</span><span class="big num" class:good={r.result >= 0} class:bad={r.result < 0}>{formatMoney(r.result)}</span></div>
      <div><span class="label">Trésorerie</span><span class="big num">{formatMoney(r.cash)}</span></div>
    </div>

    {#if r.reasons.length}
      <ol class="reasons">
        {#each r.reasons as reason}<li>{reason}</li>{/each}
      </ol>
    {/if}

    {#each r.byShop as b}
      <div class="shop">
        {#if r.byShop.length > 1}<h3>{shopName(b.shopId)}</h3>{/if}
        {#if !b.open && b.customers === 0}
          <p class="muted">Fermé ce jour-là{b.limits.includes('personne') ? ' : personne pour vendre' : ''}.</p>
        {:else}
          <p>
            <span class="num">{b.served}</span> clients servis sur <span class="num">{b.customers}</span>
            {#if b.leftQueue}· <span class="bad num">{b.leftQueue}</span> partis de la file{/if}
            {#if b.stockouts}· <span class="bad num">{b.stockouts}</span> en rupture{/if}
            · satisfaction <span class="num">{Math.round(b.satisfaction)}</span>
            {#if b.qualitySold}· qualité <span class="num">{displayQuality(b.qualitySold)}/10</span>{/if}
          </p>
          {#if Object.keys(b.sales).length}
            <ul class="sales">
              {#each Object.entries(b.sales) as [p, n]}
                {@const made = b.made[p as ProductId] ?? 0}
                <li><span>{PRODUCTS[p as ProductId].name}</span><span class="num">{n} vendus{made ? ` sur ${made} faits` : ''}</span></li>
              {/each}
            </ul>
          {/if}
          {#if b.thrown}<p class="muted"><span class="num">{b.thrown}</span> invendus jetés le soir.</p>{/if}
          {#if b.limits.length}<p class="muted">Production limitée : {b.limits.map(l => LIMITS[l] ?? l).join(', ')}.</p>{/if}
        {/if}
      </div>
    {/each}
  {/if}
</section>

<style>
  .figures { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; margin-bottom: 0.9rem; }
  .figures div { display: flex; flex-direction: column; }
  .label { font-size: 0.85rem; color: var(--muted); }
  .big { font-size: 1.35rem; font-weight: 600; }
  .period { margin-bottom: 0.75rem; }
  .reasons { margin: 0 0 0.9rem; padding-left: 1.2rem; display: grid; gap: 0.25rem; }
  .shop { border-top: 1px solid var(--line); padding-top: 0.6rem; margin-top: 0.6rem; display: grid; gap: 0.4rem; }
  .sales { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: 0.2rem 1rem; }
  .sales li { display: flex; justify-content: space-between; gap: 0.5rem; border-bottom: 1px dotted var(--line); }
  @media (max-width: 520px) { .figures { grid-template-columns: 1fr 1fr; } }
</style>
