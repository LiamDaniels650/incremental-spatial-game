<script lang="ts">
  import { game } from '../game.svelte';

  let confirmBtn = $state<HTMLButtonElement | null>(null);
  $effect(() => { if (game.question && confirmBtn) confirmBtn.focus(); });

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && game.question) game.question.answer(false);
  }
</script>

<svelte:window onkeydown={onKey} />

{#if game.question}
  {@const q = game.question}
  <div class="backdrop" role="presentation" onclick={() => q.answer(false)}>
    <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-text" tabindex="-1"
      onclick={e => e.stopPropagation()} onkeydown={e => e.stopPropagation()}>
      <p id="confirm-text">{q.text}</p>
      <div class="actions">
        <button class="ghost" onclick={() => q.answer(false)}>Annuler</button>
        <button class="primary" bind:this={confirmBtn} onclick={() => q.answer(true)}>{q.confirm}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 1rem; background: rgba(10, 13, 12, 0.72); }
  .dialog { width: min(28rem, 100%); padding: 1.25rem; background: var(--panel); border: 1px solid var(--seam-strong); border-radius: 8px; }
  p { margin: 0 0 1rem; line-height: 1.5; }
  .actions { display: flex; gap: 0.5rem; justify-content: flex-end; flex-wrap: wrap; }
  button { min-height: 44px; padding: 0.4rem 1rem; border-radius: 6px; font: inherit; cursor: pointer; }
  .ghost { background: transparent; color: var(--cream); border: 1px solid var(--seam-strong); }
  .primary { background: var(--amber); color: var(--ink); border: 1px solid var(--amber); font-weight: 600; }
</style>
