<script lang="ts">
  import { formatDate, formatMoney } from '../../core/format';
  import { ACHIEVEMENTS } from '../../content/achievements';
  import { OBJECTIVES, OBJECTIVES_DONE } from '../../content/objectives';
  import { currentObjective } from '../../systems/progress';
  import { game } from '../game.svelte';

  const s = $derived(game.state);
  const objective = $derived(currentObjective(s));
  const progress = $derived(objective?.progress?.(s) ?? null);
  const done = $derived(OBJECTIVES.slice(0, Math.min(s.objectiveIndex, OBJECTIVES.length)).reverse());
  const days = $derived(s.history.slice(-21).reverse());
  const ch = $derived(s.challenge);
</script>

<div class="cols">
  <section class="section" aria-labelledby="mi">
    <header><h2 id="mi">Mission en cours</h2><span class="muted">{Math.min(s.objectiveIndex, OBJECTIVES.length)}/{OBJECTIVES.length}</span></header>
    {#if objective}
      <p class="big">{objective.text}</p>
      {#if progress}
        <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax={progress[1]} aria-valuenow={progress[0]}><span style:width={`${(progress[0] / progress[1]) * 100}%`}></span></div>
        <p class="muted small num">{progress[0].toLocaleString('fr-FR')} / {progress[1].toLocaleString('fr-FR')}</p>
      {/if}
      {#if objective.reward}<p class="muted small">Récompense : {formatMoney(objective.reward.cash)}</p>{/if}
    {:else}<p class="big">{OBJECTIVES_DONE}</p>{/if}
    {#if done.length}
      <details>
        <summary>Missions accomplies ({done.length})</summary>
        <ul class="list">{#each done as o}<li>{o.text}</li>{/each}</ul>
      </details>
    {/if}
  </section>

  <section class="section" aria-labelledby="de">
    <header><h2 id="de">Défi du mois</h2></header>
    {#if ch}
      <p class="big">{ch.text}</p>
      <div class="meter" class:failed={ch.failed}><span style:width={`${Math.min(100, (ch.progress / Math.max(1, ch.target)) * 100)}%`}></span></div>
      <p class="muted small">{ch.failed ? 'Raté pour ce mois.' : `${Math.round(ch.progress).toLocaleString('fr-FR')} / ${ch.target.toLocaleString('fr-FR')}`}
        · récompense {[ch.reward.cash ? formatMoney(ch.reward.cash) : '', ch.reward.reputation ? `${ch.reward.reputation} de réputation` : ''].filter(Boolean).join(' et ')}</p>
    {:else}<p class="muted">Le premier défi arrive au début du mois prochain.</p>{/if}
    <p class="muted small">Défis réussis : {s.flags.challengesWon ?? 0}</p>
  </section>
</div>

<section class="section" aria-labelledby="su">
  <header><h2 id="su">Succès</h2><span class="muted">{s.achievements.length}/{ACHIEVEMENTS.length}</span></header>
  <ul class="ach">
    {#each ACHIEVEMENTS as a}
      {@const got = s.achievements.includes(a.id)}
      <li class:got><strong>{a.name}</strong><span class="small">{a.description}</span></li>
    {/each}
  </ul>
</section>

<section class="section" aria-labelledby="jo">
  <header><h2 id="jo">Les trois dernières semaines</h2><span class="muted">{s.stats.sold.toLocaleString('fr-FR')} produits vendus depuis le début</span></header>
  {#if days.length}
    <div class="scroll-x"><table class="grid">
      <thead><tr><th>Jour</th><th class="r">Clients</th><th class="r">Chiffre d’affaires</th><th class="r">Résultat</th><th>Remarque</th></tr></thead>
      <tbody>
        {#each days as r}
          <tr>
            <td>{formatDate(r.day)}</td>
            <td class="r num">{r.byShop.reduce((a, b) => a + b.served, 0)}</td>
            <td class="r num">{formatMoney(r.revenue)}</td>
            <td class="r num" class:good={r.result > 0} class:bad={r.result < 0}>{formatMoney(r.result)}</td>
            <td class="small muted">{r.reasons[0] ?? ''}</td>
          </tr>
        {/each}
      </tbody>
    </table></div>
  {:else}<p class="muted">Rien encore : passez au jour suivant.</p>{/if}
</section>

<style>
  .small { font-size: 0.82rem; }
  .big { font-size: 1.1rem; margin: 0 0 0.6rem; }
  .cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 1rem; margin-bottom: 1rem; }
  .cols .section + .section { margin-top: 0; }
  .meter { height: 8px; border-radius: 4px; background: var(--surface-2); overflow: hidden; }
  .meter span { display: block; height: 100%; background: var(--gold); }
  .meter.failed span { background: var(--brick); }
  details { margin-top: 0.9rem; }
  summary { cursor: pointer; color: var(--muted); }
  .list { margin: 0.5rem 0 0; padding-left: 1.1rem; display: grid; gap: 0.25rem; }
  .ach { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr)); gap: 0.5rem; }
  .ach li { display: grid; gap: 0.15rem; padding: 0.6rem 0.7rem; border: 1px dashed var(--line-strong); border-radius: var(--radius); color: var(--muted); }
  .ach li.got { border-style: solid; border-color: var(--gold); color: inherit; background: var(--surface); }
  .ach li.got strong { color: var(--gold); }
</style>
