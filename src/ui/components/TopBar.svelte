<script lang="ts">
  import { formatDate, formatMoney } from '../../core/format';
  import { overdraftLimit } from '../../systems/finance';
  import { game } from '../game.svelte';
  import { STAGE_NAMES, WEATHER } from '../labels';

  const s = $derived(game.state);
  const main = $derived(s.shops.find(sh => sh.id === s.founder.shopId) ?? s.shops[0]);
  const energy = $derived(Math.round(s.founder.energy));
  const burnt = $derived(s.founder.burnoutUntil !== null && s.day < s.founder.burnoutUntil);
  const beyond = $derived(s.cash < -overdraftLimit(s));
</script>

<header class="top">
  <h1 class="brand">Empire</h1>
  <div class="date">
    <span class="day">{formatDate(s.day)}</span>
    <span class="muted">{WEATHER[s.weather] ?? s.weather}</span>
  </div>
  <dl class="stats">
    <div>
      <dt>Trésorerie</dt>
      <dd class="num" class:bad={s.cash < 0}>{formatMoney(s.cash)}</dd>
      {#if s.cash < 0}<dd class="note" class:bad={beyond}>{beyond ? `au-delà du découvert · ${30 - s.overdraftDays} j avant la banque` : `découvert autorisé ${formatMoney(overdraftLimit(s))}`}</dd>{/if}
    </div>
    <div>
      <dt>Réputation</dt>
      <dd class="num">{Math.round(main?.reputation ?? 0)}<span class="muted">/100</span></dd>
    </div>
    <div class="energy">
      <dt>Votre énergie</dt>
      <dd>
        <span class="bar" class:low={energy < 30} aria-label={`${energy} sur 100`}><span style={`width:${energy}%`}></span></span>
        <span class="num">{burnt ? 'burn-out' : energy}</span>
      </dd>
    </div>
    <div>
      <dt>Étape {s.stage}</dt>
      <dd>{STAGE_NAMES[s.stage]}</dd>
    </div>
  </dl>
</header>

<style>
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; padding: 0.6rem 1rem; background: var(--facade-deep); color: #eef1f5; }
  .brand { font-family: var(--sign); font-weight: 400; font-size: 1.7rem; color: var(--gold-soft); letter-spacing: 0.04em; }
  @media (prefers-color-scheme: light) { .brand { color: #e9c983; } }
  .date { display: flex; flex-direction: column; line-height: 1.2; }
  .day { font-weight: 600; text-transform: capitalize; }
  .date .muted { color: #b6c2d2; font-size: 0.9rem; }
  .stats { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; margin: 0 0 0 auto; }
  .stats div { display: flex; flex-direction: column; }
  dt { font-size: 0.78rem; color: #b6c2d2; }
  dd { margin: 0; font-size: 1.1rem; font-weight: 600; }
  dd .muted { color: #8fa0b5; font-size: 0.85rem; }
  .note { font-size: 0.75rem; font-weight: 500; color: #f0c2bc; }
  .bad { color: #ff9c90; }
  .energy dd { display: flex; align-items: center; gap: 0.5rem; }
  .bar { display: inline-block; width: 90px; height: 8px; border-radius: 4px; background: rgba(255, 255, 255, 0.18); overflow: hidden; }
  .bar span { display: block; height: 100%; background: #8fd1a7; }
  .bar.low span { background: #ff9c90; }
  @media (max-width: 640px) {
    .stats { margin-left: 0; gap: 0.25rem 1rem; }
    dd { font-size: 1rem; }
  }
</style>
