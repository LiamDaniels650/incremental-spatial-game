<script lang="ts">
  import { formatMoney } from '../../core/format';
  import type { Employee, FounderSkill } from '../../core/types';
  import { DISTRICTS } from '../../content/districts';
  import { EMPLOYER_CHARGES, ROLES, TRAITS, XP_PER_LEVEL } from '../../content/staff';
  import { setFounderShop } from '../../systems/actions';
  import { assignManager } from '../../systems/stages';
  import { answerRaise, fire, hire, moveEmployee, setRestDays, severance } from '../../systems/staff';
  import { game } from '../game.svelte';
  import { WEEKDAYS_SHORT } from '../labels';

  const s = $derived(game.state);
  const places = $derived([...s.shops.map(sh => ({ id: sh.id, name: DISTRICTS[sh.district].name + (DISTRICTS[sh.district].market ? ' (étal)' : '') })), ...(s.lab ? [{ id: 'lab', name: 'Laboratoire' }] : [])]);
  const shopPlaces = $derived(places.filter(p => p.id !== 'lab'));
  const defaultShop = $derived(shopPlaces.find(p => p.id === s.founder.shopId)?.id ?? shopPlaces.find(p => !p.name.includes('étal'))?.id ?? shopPlaces[0]?.id ?? '');
  const SKILLS: [FounderSkill, string][] = [['pain', 'Pain'], ['patisserie', 'Pâtisserie'], ['vente', 'Vente'], ['gestion', 'Gestion']];
  let hireAt = $state<Record<string, string>>({});
  const payroll = $derived(s.staff.reduce((a, e) => a + e.salary * (1 + EMPLOYER_CHARGES), 0));

  async function doFire(e: Employee) {
    const cost = severance(s, e);
    if (await game.ask(`Licencier ${e.firstName} ${e.lastName} ? Indemnité : ${formatMoney(cost)}. Le moral de l’équipe baisse.`, 'Licencier')) game.dispatch(st => fire(st, e.id));
  }
  function rest(e: Employee, which: 0 | 1, day: number) {
    const d: [number, number] = [...e.restDays];
    d[which] = day;
    if (d[0] === d[1]) return game.toast('Choisissez deux jours différents.', 'warn');
    game.dispatch(st => setRestDays(st, e.id, d));
  }
  const mood = (m: number) => (m >= 70 ? 'good' : m < 40 ? 'bad' : '');
</script>

<section class="section" aria-labelledby="fo">
  <header><h2 id="fo">Vous</h2>
    <label class="field">Vous travaillez à
      <select value={s.founder.shopId} onchange={e => game.dispatch(st => setFounderShop(st, (e.currentTarget as HTMLSelectElement).value))}>{#each places as p}<option value={p.id}>{p.name}</option>{/each}</select>
    </label>
  </header>
  <div class="skills">
    {#each SKILLS as [k, label]}
      <div class="skill"><span class="muted">{label}</span><strong class="num">niveau {s.founder.skills[k].level}</strong><span class="bar"><span style:width={`${s.founder.skills[k].level >= 5 ? 100 : Math.min(100, (s.founder.skills[k].xp / (XP_PER_LEVEL.founder * s.founder.skills[k].level)) * 100)}%`}></span></span></div>
    {/each}
    <div class="skill"><span class="muted">Énergie</span><strong class="num">{Math.round(s.founder.energy)}/100</strong><span class="muted small">{s.founder.consecutiveDays} jours d’affilée{s.founder.burnoutUntil !== null ? ' · en arrêt' : ''}</span></div>
  </div>
</section>

<section class="section" aria-labelledby="em">
  <header><h2 id="em">Équipe</h2><span class="muted">Masse salariale chargée : <span class="num">{formatMoney(payroll)}</span> par mois</span></header>
  {#if s.staff.length}
    <ul class="people">
      {#each s.staff as e}
        <li>
          <div class="who">
            <strong>{e.firstName} {e.lastName}</strong>
            <span class="muted">{ROLES[e.role].name}, niveau {e.level}</span>
            <span class="traits">{#each e.traits as t}<span class="trait" title={TRAITS[t].description}>{TRAITS[t].name}</span>{/each}</span>
            {#if e.leavingDay !== null}<span class="bad small">Part dans {e.leavingDay - s.day} jours</span>{/if}
            {#if e.sickUntil !== null && e.sickUntil > s.day}<span class="bad small">Malade encore {e.sickUntil - s.day} j</span>{/if}
            {#if s.day - e.hiredDay < 30}<span class="muted small">Période d’essai</span>{/if}
          </div>
          <div class="facts">
            <span>Moral <strong class="num {mood(e.morale)}">{Math.round(e.morale)}</strong></span>
            <span>Salaire <strong class="num">{formatMoney(e.salary)}</strong></span>
            <label class="field small">Repos
              <select value={e.restDays[0]} onchange={ev => rest(e, 0, Number((ev.currentTarget as HTMLSelectElement).value))}>{#each WEEKDAYS_SHORT as d, i}<option value={i}>{d}</option>{/each}</select>
              <select value={e.restDays[1]} onchange={ev => rest(e, 1, Number((ev.currentTarget as HTMLSelectElement).value))}>{#each WEEKDAYS_SHORT as d, i}<option value={i}>{d}</option>{/each}</select>
            </label>
            {#if places.length > 1}
              <label class="field small">Lieu <select value={e.shopId} onchange={ev => game.dispatch(st => moveEmployee(st, e.id, (ev.currentTarget as HTMLSelectElement).value))}>{#each places as p}<option value={p.id}>{p.name}</option>{/each}</select></label>
            {/if}
          </div>
          <div class="act">
            {#if e.raiseRequested}
              <span class="small">Demande une augmentation</span>
              <button class="btn small primary" onclick={() => game.dispatch(st => answerRaise(st, e.id, true))}>Accorder</button>
              <button class="btn small" onclick={() => game.dispatch(st => answerRaise(st, e.id, false))}>Refuser</button>
            {/if}
            <button class="btn small danger" onclick={() => doFire(e)}>Licencier</button>
          </div>
        </li>
      {/each}
    </ul>
  {:else}<p class="muted">Personne pour l’instant. Les candidats arrivent chaque lundi.</p>{/if}
</section>

{#if s.stage >= 3}
  <section class="section" aria-labelledby="ge">
    <header><h2 id="ge">Gérants</h2><span class="muted">Un gérant fait le plan de sa boutique quand vous n’y êtes pas</span></header>
    {#each s.shops.filter(sh => !DISTRICTS[sh.district].market) as sh}
      <label class="field row">{DISTRICTS[sh.district].name}
        <select value={sh.managerId ?? ''} onchange={ev => game.dispatch(st => assignManager(st, sh.id, (ev.currentTarget as HTMLSelectElement).value || null), 'Seul un gérant de cette boutique peut la diriger.')}>
          <option value="">Aucun</option>
          {#each s.staff.filter(e => e.role === 'gerant') as e}<option value={e.id}>{e.firstName} {e.lastName}</option>{/each}
        </select>
      </label>
    {/each}
  </section>
{/if}

<section class="section" aria-labelledby="ca">
  <header><h2 id="ca">Candidats</h2><span class="muted">Nouveaux profils chaque lundi</span></header>
  {#if s.candidates.length}
    <ul class="people">
      {#each s.candidates as c}
        <li>
          <div class="who">
            <strong>{c.firstName} {c.lastName}</strong>
            <span class="muted">{ROLES[c.role].name}, niveau {c.level}</span>
            <span class="traits">{#each c.traits as t}<span class="trait" title={TRAITS[t].description}>{TRAITS[t].name}</span>{/each}</span>
            <span class="muted small">{c.expires - s.day > 0 ? `Disponible encore ${c.expires - s.day} j` : 'Dernier jour'}</span>
          </div>
          <div class="facts"><span>Demande <strong class="num">{formatMoney(c.salary)}</strong> brut</span><span class="muted small">soit {formatMoney(c.salary * (1 + EMPLOYER_CHARGES))} chargé</span></div>
          <div class="act">
            {#if shopPlaces.length > 1}
              <select aria-label="Lieu de travail" value={hireAt[c.id] ?? defaultShop} onchange={ev => (hireAt = { ...hireAt, [c.id]: (ev.currentTarget as HTMLSelectElement).value })}>{#each shopPlaces as p}<option value={p.id}>{p.name}</option>{/each}</select>
            {/if}
            <button class="btn small primary" onclick={() => game.dispatch(st => hire(st, c.id, hireAt[c.id] ?? defaultShop), 'Embauche impossible.')}>Embaucher</button>
          </div>
        </li>
      {/each}
    </ul>
  {:else}<p class="muted">Aucun candidat cette semaine.</p>{/if}
</section>

<style>
  .small { font-size: 0.82rem; }
  .skills { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.75rem; }
  .skill { display: grid; gap: 0.2rem; }
  .bar { height: 5px; border-radius: 3px; background: var(--surface-2); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--gold); }
  .people { list-style: none; margin: 0; padding: 0; display: grid; }
  .people li { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1.4fr) auto; gap: 0.5rem 1rem; align-items: center; padding: 0.7rem 0; border-bottom: 1px solid var(--line); }
  .people li:last-child { border-bottom: 0; }
  @media (max-width: 760px) { .people li { grid-template-columns: minmax(0, 1fr); } }
  .who, .facts { display: flex; flex-wrap: wrap; gap: 0.25rem 0.75rem; align-items: center; }
  .who strong { width: 100%; }
  .traits { display: flex; flex-wrap: wrap; gap: 0.25rem; }
  .trait { font-size: 0.78rem; padding: 0.05rem 0.45rem; border-radius: 999px; border: 1px solid var(--line-strong); }
  .act { display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; justify-content: flex-end; }
  .row { display: flex; justify-content: space-between; padding: 0.4rem 0; }
  select { min-height: 32px; border: 1px solid var(--line-strong); border-radius: var(--radius); background: var(--surface); color: inherit; font: inherit; padding: 0 0.3rem; }
</style>
