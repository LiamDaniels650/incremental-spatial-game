<script lang="ts">
  import { game } from '../game.svelte';
  import { choiceAvailable, describeChoice, eventDef, resolveEvent } from '../../systems/events';

  const s = $derived(game.state);
  const ev = $derived(s.event ? eventDef(s.event.id) : undefined);
  const left = $derived(s.event ? Math.max(0, Math.ceil(s.event.expiresAt - s.clock)) : 0);
</script>

{#if s.event && ev}
  <section class="event" aria-live="polite" aria-labelledby="event-title">
    <div class="head">
      <h2 id="event-title">{ev.title}</h2>
      <span class="timer" aria-label="Temps restant">{left} s</span>
    </div>
    <p id="event-text">{ev.text}</p>
    <div class="choices">
      {#each ev.choices as c, i (i)}
        <button class="choice" disabled={!choiceAvailable(s, i)} onclick={() => game.dispatch(st => resolveEvent(st, i))}>
          <strong>{c.label}</strong>
          {#each describeChoice(s, i) as line, j (j)}<span>{line}</span>{/each}
        </button>
      {/each}
    </div>
    <p class="small">Sans réponse, l'occasion passe sans conséquence.</p>
  </section>
{/if}

<style>
  .event { border: 1px solid var(--amber); border-radius: 8px; background: color-mix(in srgb, var(--amber) 10%, var(--panel)); padding: 0.9rem 1rem; }
  .head { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; }
  h2 { font-family: var(--display); margin: 0; font-size: 1.15rem; color: var(--amber); }
  .timer { font-family: var(--display); font-variant-numeric: tabular-nums; color: var(--muted); }
  p { margin: 0.3rem 0 0.6rem; }
  .choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 0.5rem; }
  .choice { display: grid; gap: 0.15rem; text-align: left; min-height: 44px; padding: 0.6rem 0.75rem; border: 1px solid var(--seam-strong); border-radius: 6px; background: var(--panel); color: var(--cream); font: inherit; cursor: pointer; }
  .choice:hover:not(:disabled) { border-color: var(--amber); }
  .choice:disabled { opacity: 0.5; cursor: not-allowed; }
  .choice span { font-size: 0.85rem; color: var(--muted); }
  .small { font-size: 0.8rem; color: var(--muted); margin: 0.5rem 0 0; }
</style>
