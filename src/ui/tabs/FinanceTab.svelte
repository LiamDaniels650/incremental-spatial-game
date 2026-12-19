<script lang="ts">
  import { formatMoney } from '../../core/format';
  import type { InvestorId, LoanId } from '../../core/types';
  import { BANKRUPTCY_DAYS, INVESTORS, LOANS } from '../../content/finance';
  import { borrow, canBorrow, canRaise, maxLoan, monthlyCosts, monthlyPayment, overdraftLimit, raiseFunds, repay, valuation } from '../../systems/finance';
  import { game } from '../game.svelte';

  const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const s = $derived(game.state);
  const months = $derived(s.months.slice(-12).reverse());
  const scale = $derived(Math.max(1, ...months.map(m => Math.max(m.revenue, m.ingredients + m.wages + m.rent + m.other))));
  const draft = $derived(s.monthDraft);
  const loanIds = Object.keys(LOANS) as LoanId[];
  const investorIds = Object.keys(INVESTORS) as InvestorId[];
  const fixed = $derived(monthlyCosts(s));
  const value = $derived(valuation(s));
  let amounts = $state<Partial<Record<LoanId, number>>>({});

  async function take(id: LoanId) {
    const amount = Math.round(amounts[id] ?? maxLoan(s, id));
    const def = LOANS[id];
    if (await game.ask(`Emprunter ${formatMoney(amount)} (${def.name}) sur ${def.months} mois à ${(def.rate * 100).toLocaleString('fr-FR')} % ? Mensualité : ${formatMoney(monthlyPayment(amount, def.rate, def.months))}.`, 'Emprunter'))
      game.dispatch(st => borrow(st, id, amount), 'Montant refusé par la banque.');
  }
  async function payBack(id: LoanId, remaining: number) {
    if (await game.ask(`Rembourser d’un coup les ${formatMoney(remaining)} restants ?`, 'Rembourser')) game.dispatch(st => repay(st, id), 'Trésorerie insuffisante pour rembourser.');
  }
  async function raise(id: InvestorId) {
    const inv = INVESTORS[id];
    if (await game.ask(`Céder ${Math.round(inv.share * 100)} % de l’entreprise au ${inv.name.toLowerCase()} contre ${formatMoney(value * inv.share)} ? C’est définitif.`, 'Céder les parts')) game.dispatch(st => raiseFunds(st, id));
  }
</script>

<div class="cols">
  <section class="section" aria-labelledby="tr">
    <header><h2 id="tr">Trésorerie</h2></header>
    <dl class="facts">
      <div><dt>En caisse</dt><dd class="num" class:bad={s.cash < 0}>{formatMoney(s.cash)}</dd></div>
      <div><dt>Découvert autorisé</dt><dd class="num">{formatMoney(overdraftLimit(s))}</dd></div>
      <div><dt>Charges fixes par mois</dt><dd class="num">{formatMoney(fixed.rent + fixed.loans + fixed.insurance + fixed.accountant + fixed.panneau)}</dd></div>
      <div><dt>Valeur de l’entreprise</dt><dd class="num">{formatMoney(value)}</dd></div>
      {#if s.ownership < 1}<div><dt>Vos parts</dt><dd class="num">{Math.round(s.ownership * 100)} %</dd></div>{/if}
    </dl>
    {#if s.overdraftDays > 0}
      <p class="alert">Sous le découvert autorisé depuis <strong>{s.overdraftDays}</strong> jour{s.overdraftDays > 1 ? 's' : ''}. À {BANKRUPTCY_DAYS} jours, la banque {s.safeguards === 0 ? 'propose une procédure de sauvegarde' : 'liquide l’entreprise'}.</p>
    {/if}
    {#if s.safeguardUntil !== null && s.safeguardUntil > s.day}
      <p class="alert">Procédure de sauvegarde : prêts suspendus encore {s.safeguardUntil - s.day} jours, puis remboursés avec 10 % de pénalité.</p>
    {/if}
  </section>

  <section class="section" aria-labelledby="mo">
    <header><h2 id="mo">Ce mois-ci</h2><span class="muted">en cours</span></header>
    <dl class="facts">
      <div><dt>Chiffre d’affaires</dt><dd class="num">{formatMoney(draft.revenue)}</dd></div>
      <div><dt>Ingrédients</dt><dd class="num">{formatMoney(draft.ingredients)}</dd></div>
      <div><dt>Salaires</dt><dd class="num">{formatMoney(draft.wages)}</dd></div>
      <div><dt>Loyers</dt><dd class="num">{formatMoney(draft.rent)}</dd></div>
      <div><dt>Autres frais</dt><dd class="num">{formatMoney(draft.other)}</dd></div>
      <div><dt>Résultat</dt><dd class="num" class:good={draft.revenue - draft.ingredients - draft.wages - draft.rent - draft.other >= 0} class:bad={draft.revenue - draft.ingredients - draft.wages - draft.rent - draft.other < 0}>{formatMoney(draft.revenue - draft.ingredients - draft.wages - draft.rent - draft.other)}</dd></div>
    </dl>
  </section>
</div>

<section class="section" aria-labelledby="hi">
  <header><h2 id="hi">Mois passés</h2><span class="legend"><span class="sw rev"></span>chiffre d’affaires <span class="sw cost"></span>dépenses</span></header>
  {#if months.length}
    <ul class="bars">
      {#each months as m}
        {@const costs = m.ingredients + m.wages + m.rent + m.other}
        <li>
          <span class="when">{MONTHS[m.month - 1]} {m.year}</span>
          <span class="track">
            <span class="bar rev" style:width={`${(m.revenue / scale) * 100}%`}></span>
            <span class="bar cost" style:width={`${(costs / scale) * 100}%`}></span>
          </span>
          <span class="num res" class:good={m.result >= 0} class:bad={m.result < 0}>{m.result >= 0 ? '+' : ''}{formatMoney(m.result)}</span>
        </li>
      {/each}
    </ul>
  {:else}<p class="muted">Le premier bilan mensuel arrive à la fin du mois.</p>{/if}
</section>

<section class="section" aria-labelledby="lo">
  <header><h2 id="lo">La banque</h2></header>
  {#if s.loans.length}
    <table class="grid">
      <thead><tr><th>Prêt</th><th class="r">Emprunté</th><th class="r">Reste dû</th><th class="r">Mensualité</th><th class="r">Échéances</th><th></th></tr></thead>
      <tbody>
        {#each s.loans as l}
          <tr>
            <td>{LOANS[l.id].name}{#if l.suspendedUntil !== null && l.suspendedUntil > s.day}<div class="muted small">suspendu</div>{/if}</td>
            <td class="r num">{formatMoney(l.principal)}</td>
            <td class="r num">{formatMoney(l.remaining)}</td>
            <td class="r num">{formatMoney(l.monthly)}</td>
            <td class="r num">{l.monthly > 0 ? Math.ceil(l.remaining / l.monthly - 0.01) : '—'}</td>
            <td class="r"><button class="btn small" onclick={() => payBack(l.id, l.remaining)}>Rembourser</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
  <ul class="cards">
    {#each loanIds.filter(id => !s.loans.some(l => l.id === id)) as id}
      {@const def = LOANS[id]}
      {@const max = maxLoan(s, id)}
      <li>
        <div><strong>{def.name}</strong> <span class="muted small">{(def.rate * 100).toLocaleString('fr-FR')} % sur {def.months} mois</span><div class="muted small">{def.description}</div></div>
        {#if max > 0}
          <div class="borrow">
            <label class="field"><span class="sr">Montant</span><input type="number" min="100" step="100" max={max} value={Math.floor(amounts[id] ?? max)} oninput={e => (amounts = { ...amounts, [id]: Number((e.currentTarget as HTMLInputElement).value) })} /> €</label>
            <button class="btn small primary" disabled={!canBorrow(s, id, Math.round(amounts[id] ?? max))} onclick={() => take(id)}>Emprunter</button>
            <span class="muted small">jusqu’à {formatMoney(max)}</span>
          </div>
        {:else}<span class="muted small">Pas accessible pour le moment.</span>{/if}
      </li>
    {/each}
  </ul>
</section>

{#if s.stage >= 3}
  <section class="section" aria-labelledby="in">
    <header><h2 id="in">Investisseurs</h2><span class="muted">Valeur : 36 mois de résultat moyen + trésorerie − dettes</span></header>
    <ul class="cards">
      {#each investorIds as id}
        {@const inv = INVESTORS[id]}
        <li>
          <div><strong>{inv.name}</strong><div class="muted small">Prend {Math.round(inv.share * 100)} % si l’entreprise vaut au moins {formatMoney(inv.minValuation)}.</div></div>
          {#if s.investors.includes(id)}<span class="good small">Au capital</span>
          {:else}<button class="btn small" disabled={!canRaise(s, id)} onclick={() => raise(id)}>Lever {formatMoney(value * inv.share)}</button>{/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .small { font-size: 0.82rem; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 1rem; margin-bottom: 1rem; }
  .cols .section + .section { margin-top: 0; }
  .facts { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 0.75rem 1rem; margin: 0; }
  .facts dt { color: var(--muted); font-size: 0.85rem; }
  .facts dd { margin: 0.1rem 0 0; font-size: 1.2rem; font-weight: 600; }
  .alert { margin: 0.9rem 0 0; padding: 0.6rem 0.75rem; border-left: 3px solid var(--brick); background: var(--surface-2); }
  .legend { display: flex; align-items: center; gap: 0.4rem; color: var(--muted); font-size: 0.85rem; }
  .sw { width: 0.8rem; height: 0.5rem; border-radius: 2px; display: inline-block; margin-left: 0.5rem; }
  .sw.rev, .bar.rev { background: var(--sage); }
  .sw.cost, .bar.cost { background: var(--brick); opacity: 0.75; }
  .bars { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.45rem; }
  .bars li { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr) 7rem; align-items: center; gap: 0.75rem; }
  .when { font-size: 0.88rem; color: var(--muted); }
  .track { display: grid; gap: 2px; }
  .bar { height: 7px; border-radius: 2px; min-width: 2px; }
  .res { text-align: right; }
  .cards { list-style: none; padding: 0; margin: 0.75rem 0 0; display: grid; gap: 0.6rem; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); }
  .cards li { display: grid; gap: 0.5rem; padding: 0.7rem 0.8rem; border: 1px solid var(--line); border-radius: var(--radius); }
  .borrow { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
</style>
