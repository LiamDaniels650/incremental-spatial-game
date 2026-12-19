<script lang="ts">
  import { game } from '../game.svelte';
  import { MODULES } from '../../content/modules';
  import { formatNumber } from '../../core/format';
  import { swap } from '../../systems/grid';
  import { synergyAt } from '../../systems/modifiers';
  import { era } from '../../systems/unlocks';
  import { RESOURCES } from '../labels';
  import type { ResourceId } from '../../core/types';

  const s = $derived(game.state);
  const size = $derived(s.grid.size);
  const outputs = $derived(new Map(game.rates.bays.map(b => [b.index, b])));

  type Side = 'left' | 'right' | 'top' | 'bottom';
  function side(i: number, from: number): Side {
    if (from === i - 1) return 'left';
    if (from === i + 1) return 'right';
    if (from === i - size) return 'top';
    return 'bottom';
  }

  function mainOutput(i: number): string {
    const b = outputs.get(i);
    if (!b) return '';
    for (const [k, v] of Object.entries(b.output)) {
      if (!v || v.lte(0)) continue;
      if (k === 'energy') return `⚡ ${formatNumber(v)}`;
      if (k === 'crew') return `👩‍🚀 ${formatNumber(v)}`;
      return `${RESOURCES[k as ResourceId].icon} ${formatNumber(v)}/s`;
    }
    return '';
  }

  function click(i: number) {
    if (game.swapFrom !== null) {
      const from = game.swapFrom;
      game.swapFrom = null;
      if (from !== i) {
        game.dispatch(st => swap(st, from, i));
        game.selected = i;
        return;
      }
    }
    game.selected = game.selected === i ? null : i;
    if (game.selected !== null && window.matchMedia('(max-width: 700px)').matches) {
      requestAnimationFrame(() => document.getElementById('bay-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }
</script>

<section class="schematic" aria-label="Plan de la station">
  {#if game.swapFrom !== null}
    <p class="hint">Choisissez la baie de destination. <button class="link" onclick={() => (game.swapFrom = null)}>Annuler</button></p>
  {/if}
  <div class="grid" style:--n={size}>
    {#each s.grid.bays as bay, i (i)}
      {@const syn = bay ? synergyAt(s, i) : null}
      {@const disabled = bay ? bay.disabledUntil > s.clock : false}
      <button
        class="bay"
        class:empty={!bay}
        class:selected={game.selected === i}
        class:swapping={game.swapFrom === i}
        class:offline={disabled}
        onclick={() => click(i)}
        aria-label={bay ? `${MODULES[bay.module].name}, niveau ${bay.level}` : 'Baie vide'}
      >
        {#if bay}
          <span class="icon" aria-hidden="true">{MODULES[bay.module].icon}</span>
          <span class="name">{MODULES[bay.module].name}</span>
          <span class="lvl">niv. {bay.level}</span>
          <span class="out">{disabled ? 'hors service' : mainOutput(i)}</span>
          {#if syn && syn.multiplier !== 1}
            <span class="mult" class:bad={syn.multiplier < 1}>×{syn.multiplier.toFixed(2)}</span>
          {/if}
          {#if syn}
            {#each syn.sources as src (src.synergyId + src.from)}
              <span class="link-mark {side(i, src.from)}" class:bad={src.bonus < 0} aria-hidden="true"></span>
            {/each}
          {/if}
        {:else}
          <span class="plus" aria-hidden="true">+</span>
        {/if}
      </button>
    {/each}
  </div>
  {#if era(s) >= 2}
    <p class="legend"><span class="sw good"></span> liaison bénéfique <span class="sw bad"></span> liaison gênante</p>
  {/if}
</section>

<style>
  .schematic {
    background:
      linear-gradient(var(--grid-line) 1px, transparent 1px) 0 0 / 24px 24px,
      linear-gradient(90deg, var(--grid-line) 1px, transparent 1px) 0 0 / 24px 24px,
      var(--deck);
    border: 1px solid var(--seam);
    border-radius: 8px;
    padding: clamp(0.5rem, 2vw, 1rem);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(var(--n), 1fr);
    gap: clamp(4px, 1vw, 10px);
    max-width: min(100%, calc(var(--n) * 8.5rem));
    margin-inline: auto;
  }
  .bay {
    position: relative;
    aspect-ratio: 1;
    min-height: 44px;
    display: grid;
    grid-template-rows: 1fr auto auto auto;
    justify-items: center;
    align-content: center;
    padding: 0.3rem;
    border: 1px solid var(--seam-strong);
    border-radius: 4px;
    background: var(--panel);
    color: var(--cream);
    font: inherit;
    cursor: pointer;
    overflow: visible;
    text-align: center;
  }
  .bay:hover { border-color: var(--amber); }
  .bay.selected { outline: 2px solid var(--amber); outline-offset: 1px; }
  .bay.swapping { outline: 2px dashed var(--teal); }
  .bay.offline { opacity: 0.45; }
  .bay.empty { background: transparent; border-style: dashed; color: var(--muted); }
  .plus { font-size: 1.4rem; align-self: center; }
  .icon { font-size: clamp(1rem, 3vw, 1.6rem); line-height: 1; align-self: end; }
  .name { font-size: clamp(0.55rem, 1.3vw, 0.75rem); color: var(--muted); line-height: 1.1; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lvl { font-family: var(--display); font-weight: 600; font-size: clamp(0.7rem, 1.6vw, 0.95rem); }
  .out { font-size: clamp(0.55rem, 1.2vw, 0.72rem); color: var(--teal); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .mult { position: absolute; top: 2px; right: 4px; font-size: 0.65rem; color: var(--teal); font-family: var(--display); }
  .mult.bad { color: var(--red); }
  .link-mark { position: absolute; background: var(--teal); border-radius: 2px; pointer-events: none; }
  .link-mark.bad { background: var(--red); }
  .link-mark.left, .link-mark.right { top: 35%; height: 30%; width: 4px; }
  .link-mark.left { left: -3px; }
  .link-mark.right { right: -3px; }
  .link-mark.top, .link-mark.bottom { left: 35%; width: 30%; height: 4px; }
  .link-mark.top { top: -3px; }
  .link-mark.bottom { bottom: -3px; }
  .hint { margin: 0 0 0.5rem; color: var(--teal); }
  .link { background: none; border: none; color: var(--amber); text-decoration: underline; cursor: pointer; font: inherit; min-height: 44px; }
  .legend { margin: 0.6rem 0 0; font-size: 0.8rem; color: var(--muted); display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; }
  .sw { display: inline-block; width: 14px; height: 4px; border-radius: 2px; }
  .sw.good { background: var(--teal); }
  .sw.bad { background: var(--red); margin-left: 0.6rem; }
</style>
