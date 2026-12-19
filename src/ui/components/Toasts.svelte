<script lang="ts">
  import { game } from '../game.svelte';
</script>

<div class="toasts" aria-live="polite">
  {#each game.toasts as t (t.id)}
    <p class="toast {t.tone}">{t.text}</p>
  {/each}
</div>

<style>
  .toasts { position: fixed; right: 1rem; bottom: 1rem; display: grid; gap: 0.4rem; z-index: 10; max-width: min(24rem, calc(100vw - 2rem)); pointer-events: none; }
  .toast { margin: 0; padding: 0.6rem 0.85rem; border-radius: 6px; background: var(--panel-2); border: 1px solid var(--seam-strong); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35); animation: rise 180ms ease-out; }
  .toast.success { border-color: var(--teal); }
  .toast.era { border-color: var(--amber); color: var(--amber); font-family: var(--display); }
  @keyframes rise { from { transform: translateY(6px); opacity: 0; } to { transform: none; opacity: 1; } }
</style>
