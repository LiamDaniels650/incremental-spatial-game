<script lang="ts">
  import { game } from '../game.svelte';
</script>

<div class="toasts" role="status" aria-live="polite">
  {#each game.toasts as t (t.id)}
    <div class="toast {t.tone}">{t.text}</div>
  {/each}
</div>

<style>
  .toasts { position: fixed; right: 1rem; bottom: 5.5rem; z-index: 30; display: grid; gap: 0.4rem; width: min(24rem, calc(100% - 2rem)); pointer-events: none; }
  .toast { padding: 0.55rem 0.8rem; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--line-strong); border-left: 4px solid var(--facade); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.15); font-size: 0.95rem; }
  .toast.good { border-left-color: var(--sage); }
  .toast.warn { border-left-color: var(--brick); }
  @media (max-width: 600px) { .toasts { top: 0.75rem; bottom: auto; right: 0.75rem; width: calc(100% - 1.5rem); } }
</style>
