<script lang="ts">
  import { eventChoices, eventTitle } from '../../systems/events';
  import { game } from '../game.svelte';

  const s = $derived(game.state);
  const head = $derived(s.event ? eventTitle(s) : null);
  const choices = $derived(s.event ? eventChoices(s) : []);
  let first = $state<HTMLButtonElement | null>(null);
  $effect(() => { if (head && first) first.focus(); });
</script>

{#if s.event && head}
  <div class="backdrop">
    <div class="card" role="dialog" aria-modal="true" aria-labelledby="event-title">
      <p class="kicker">Une décision vous attend</p>
      <h2 id="event-title">{head.title}</h2>
      <p class="text">{head.text}</p>
      <div class="choices">
        {#each choices as c, i}
          {#if i === 0}
            <button class="choice" bind:this={first} onclick={() => game.choose(i)}><strong>{c.label}</strong>{#if c.detail}<span>{c.detail}</span>{/if}</button>
          {:else}
            <button class="choice" onclick={() => game.choose(i)}><strong>{c.label}</strong>{#if c.detail}<span>{c.detail}</span>{/if}</button>
          {/if}
        {/each}
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop { position: fixed; inset: 0; z-index: 40; display: grid; place-items: center; padding: 1rem; background: rgba(16, 22, 31, 0.55); }
  .card { width: min(32rem, 100%); padding: 1.4rem 1.4rem 1.2rem; background: var(--surface); border-radius: 10px; border-top: 6px solid var(--gold); box-shadow: 0 20px 50px rgba(0, 0, 0, 0.3); }
  .kicker { color: var(--muted); font-size: 0.9rem; margin-bottom: 0.25rem; }
  h2 { font-size: 1.4rem; margin-bottom: 0.5rem; }
  .text { margin-bottom: 1rem; line-height: 1.5; }
  .choices { display: grid; gap: 0.5rem; }
  .choice { display: flex; flex-direction: column; align-items: flex-start; gap: 0.15rem; text-align: left; padding: 0.65rem 0.85rem; border: 1px solid var(--line-strong); border-radius: var(--radius); background: var(--surface-2); }
  .choice:hover { border-color: var(--facade); }
  .choice span { color: var(--muted); font-size: 0.92rem; }
</style>
