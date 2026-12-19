<script lang="ts">
  import type { Shop } from '../../core/types';
  let { shop }: { shop: Shop | undefined } = $props();
</script>
<section class="section"><p class="muted">Bientôt{shop ? '' : ''}.</p></section>
