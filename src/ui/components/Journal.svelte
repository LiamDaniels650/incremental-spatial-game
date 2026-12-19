<script lang="ts">
  import { game } from '../game.svelte';
  import { ACHIEVEMENTS } from '../../content/achievements';
  import { OBJECTIVES } from '../../content/objectives';
  import { MILESTONE_COMPLETE_TEXT } from '../../content/refoundation';
  import { formatDuration, formatNumber } from '../../core/format';
  import { RESOURCE_IDS } from '../../core/types';
  import { currentObjective } from '../../systems/progress';
  import { RESOURCES } from '../labels';

  const s = $derived(game.state);
  const obj = $derived(currentObjective(s));
  const progress = $derived(obj?.progress ? obj.progress(s) : null);
  const earned = $derived(new Set(s.achievements));

  function rewardText(r: Record<string, number | undefined>) {
    return Object.entries(r).map(([k, v]) => `${formatNumber(v!)} ${k === 'plans' ? 'plans' : RESOURCES[k as keyof typeof RESOURCES].name.toLowerCase()}`).join(', ');
  }
</script>

<div class="journal">
  <section class="card">
    <h2>Mission en cours</h2>
    {#if obj}
      <p class="mission">{obj.text}</p>
      {#if progress}
        {@const pct = Math.min(100, (progress[0] / progress[1]) * 100)}
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={progress[1]} aria-valuenow={Math.min(progress[0], progress[1])}>
          <span style:width="{pct}%"></span>
        </div>
        <p class="small muted">{formatNumber(Math.min(progress[0], progress[1]))} / {formatNumber(progress[1])}</p>
      {/if}
      <p class="small">Récompense : {rewardText(obj.reward)}</p>
      <p class="small muted">Mission {s.objectiveIndex + 1} sur {OBJECTIVES.length}</p>
    {:else}
      <p>{MILESTONE_COMPLETE_TEXT}</p>
    {/if}
  </section>

  <section class="card">
    <h2>Succès <span class="count">{s.achievements.length} / {ACHIEVEMENTS.length}</span></h2>
    <p class="small muted">Chaque succès augmente toute la production de 1 %.</p>
    <ul class="achievements">
      {#each ACHIEVEMENTS as a (a.id)}
        <li class:got={earned.has(a.id)}>
          <strong>{a.name}</strong>
          <span class="small">{a.description}</span>
        </li>
      {/each}
    </ul>
  </section>

  <section class="card">
    <h2>Statistiques</h2>
    <dl>
      <dt>Temps de jeu</dt><dd>{formatDuration(s.stats.activeTime)} actif, {formatDuration(s.stats.offlineTime)} en absence</dd>
      <dt>Plus longue absence</dt><dd>{formatDuration(s.stats.longestOffline)}</dd>
      <dt>Événements résolus</dt><dd>{s.stats.eventsResolved}</dd>
      <dt>Refondations</dt><dd>{s.prestige.refoundations}</dd>
      <dt>Plans gagnés au total</dt><dd>{formatNumber(s.prestige.plansEver)}</dd>
      <dt>Plus haut niveau de module</dt><dd>{s.stats.maxLevel}</dd>
      {#each RESOURCE_IDS as r (r)}
        {#if s.stats.produced[r].gt(0)}
          <dt>{RESOURCES[r].name} produit</dt><dd>{formatNumber(s.stats.produced[r])} au total, {formatNumber(s.stats.producedRun[r])} depuis la refondation</dd>
        {/if}
      {/each}
    </dl>
  </section>
</div>

<style>
  .journal { display: grid; gap: 0.75rem; }
  .card { background: var(--panel); border: 1px solid var(--seam); border-radius: 8px; padding: 1rem; }
  h2 { font-family: var(--display); margin: 0 0 0.4rem; font-size: 1.15rem; }
  .count { color: var(--amber); font-size: 0.95rem; }
  .mission { font-size: 1.15rem; margin: 0.2rem 0 0.5rem; }
  .bar { height: 8px; background: var(--seam); border-radius: 4px; overflow: hidden; max-width: 28rem; }
  .bar span { display: block; height: 100%; background: var(--amber); }
  .small { font-size: 0.85rem; margin: 0.3rem 0; }
  .muted { color: var(--muted); }
  .achievements { list-style: none; margin: 0.5rem 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr)); gap: 0.4rem; }
  .achievements li { display: grid; padding: 0.5rem 0.65rem; border: 1px dashed var(--seam-strong); border-radius: 6px; color: var(--muted); }
  .achievements li.got { border-style: solid; border-color: var(--teal); color: var(--cream); }
  .achievements li.got strong::before { content: '★ '; color: var(--teal); }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 0.3rem 1rem; margin: 0; font-variant-numeric: tabular-nums; }
  dt { color: var(--muted); }
  dd { margin: 0; }
  @media (max-width: 700px) { dl { grid-template-columns: 1fr; } dd { margin-bottom: 0.4rem; } }
</style>
