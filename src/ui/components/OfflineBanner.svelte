<script lang="ts">
  import { game } from '../game.svelte';
  import { formatDuration, formatNumber } from '../../core/format';
  import type { Decimal } from '../../core/decimal';
  import type { ResourceId } from '../../core/types';
  import { RESOURCES } from '../labels';

  const gains = $derived(Object.entries(game.offlineGains ?? {}) as [ResourceId, Decimal][]);
</script>

{#if game.offlineSeconds > 0}
  <section class="banner" role="status">
    <div>
      <strong>Pendant votre absence ({formatDuration(game.offlineSeconds)})</strong>
      {#if gains.length}
        <p>La station a produit {gains.map(([r, v]) => `${formatNumber(v)} ${RESOURCES[r].name.toLowerCase()}`).join(', ')}.</p>
      {:else}
        <p>La station n’a rien produit : construisez des modules pour qu’elle travaille en votre absence.</p>
      {/if}
    </div>
    <button class="close" onclick={() => game.dismissOffline()} aria-label="Fermer">×</button>
  </section>
{/if}

<style>
  .banner { display: flex; gap: 1rem; align-items: flex-start; justify-content: space-between; padding: 0.7rem 1rem; border: 1px solid var(--teal); border-radius: 8px; background: color-mix(in srgb, var(--teal) 12%, var(--panel)); }
  p { margin: 0.2rem 0 0; }
  .close { min-width: 44px; min-height: 44px; background: transparent; border: none; color: var(--cream); font-size: 1.4rem; cursor: pointer; }
</style>
