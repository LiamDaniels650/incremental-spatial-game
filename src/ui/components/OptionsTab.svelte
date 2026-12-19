<script lang="ts">
  import { game } from '../game.svelte';
  import { exportSave, importSave } from '../../core/save';
  import { newGame } from '../../core/state';

  let exported = $state('');
  let incoming = $state('');
  let message = $state('');

  function doExport() {
    exported = exportSave(game.state);
    navigator.clipboard?.writeText(exported).then(() => (message = 'Sauvegarde copiée dans le presse-papiers.'), () => (message = 'Copiez le texte ci-dessous.'));
  }

  async function doImport() {
    const s = importSave(incoming);
    if (!s) { message = 'Ce texte n’est pas une sauvegarde valide. Vérifiez qu’il a été copié en entier.'; return; }
    if (!(await game.ask('Remplacer la partie en cours par cette sauvegarde ?', 'Importer'))) return;
    game.replace(s);
    incoming = '';
    message = 'Sauvegarde importée.';
  }

  function doSave() {
    game.persist();
    message = 'Partie sauvegardée.';
  }

  async function doReset() {
    if (!(await game.ask('Effacer toute la progression, refondations et succès compris ?', 'Effacer'))) return;
    if (!(await game.ask('Dernière confirmation : la partie sera perdue définitivement. Continuer ?', 'Tout effacer'))) return;
    game.replace(newGame(Date.now(), Math.floor(Math.random() * 2 ** 31)));
    message = 'Nouvelle partie commencée.';
  }
</script>

<section class="card">
  <h2>Options</h2>
  <p class="small muted">La partie se sauvegarde toute seule toutes les 10 secondes et quand vous quittez la page.</p>
  <div class="actions">
    <button class="ghost" onclick={doSave}>Sauvegarder maintenant</button>
    <button class="ghost" onclick={doExport}>Exporter la sauvegarde</button>
  </div>
  {#if exported}
    <label class="small" for="export">Gardez ce texte en lieu sûr pour restaurer la partie sur un autre appareil :</label>
    <textarea id="export" readonly rows="4" value={exported}></textarea>
  {/if}

  <h3>Importer une sauvegarde</h3>
  <textarea rows="4" bind:value={incoming} placeholder="Collez ici le texte d’une sauvegarde exportée"></textarea>
  <button class="ghost" disabled={!incoming.trim()} onclick={doImport}>Importer</button>

  <h3>Recommencer</h3>
  <button class="ghost danger" onclick={doReset}>Effacer la partie</button>

  {#if message}<p class="message" role="status">{message}</p>{/if}
</section>

<style>
  .card { background: var(--panel); border: 1px solid var(--seam); border-radius: 8px; padding: 1rem; display: grid; gap: 0.5rem; max-width: 46rem; }
  h2 { font-family: var(--display); margin: 0; font-size: 1.15rem; }
  h3 { font-family: var(--display); margin: 0.8rem 0 0; font-size: 1rem; }
  .small { font-size: 0.85rem; }
  .muted { color: var(--muted); }
  .actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
  textarea { width: 100%; background: var(--deck); color: var(--cream); border: 1px solid var(--seam-strong); border-radius: 6px; padding: 0.5rem; font: 0.8rem/1.3 ui-monospace, monospace; resize: vertical; }
  .ghost { justify-self: start; min-height: 44px; padding: 0.4rem 0.9rem; background: transparent; color: var(--cream); border: 1px solid var(--seam-strong); border-radius: 6px; font: inherit; cursor: pointer; }
  .ghost:disabled { opacity: 0.5; cursor: not-allowed; }
  .ghost.danger { color: var(--red); border-color: color-mix(in srgb, var(--red) 50%, transparent); }
  .message { color: var(--teal); margin: 0.4rem 0 0; }
</style>
