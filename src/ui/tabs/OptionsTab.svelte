<script lang="ts">
  import { setAutoPlan } from '../../systems/actions';
  import { game } from '../game.svelte';

  let exported = $state('');
  let incoming = $state('');
  let area: HTMLTextAreaElement | undefined = $state();

  function save() {
    game.persist();
    game.toast('Partie sauvegardée.', 'good');
  }
  function doExport() { exported = game.exportText(); }
  async function copy() {
    try {
      await navigator.clipboard.writeText(exported);
      game.toast('Code copié.', 'good');
    } catch {
      area?.select();
      game.toast('Copie bloquée par le navigateur : le texte est sélectionné, copiez-le à la main.', 'warn');
    }
  }
  async function doImport() {
    if (!incoming.trim()) return game.toast('Collez d’abord un code de sauvegarde.', 'warn');
    if (!(await game.ask('Remplacer la partie en cours par celle-ci ?', 'Importer'))) return;
    if (game.importText(incoming.trim())) { incoming = ''; game.toast('Partie importée.', 'good'); }
    else game.toast('Ce code n’est pas une sauvegarde valide. Rien n’a changé.', 'warn');
  }
  async function restart() {
    if (!(await game.ask('Commencer une nouvelle partie ? La partie en cours sera effacée.', 'Continuer'))) return;
    if (!(await game.ask('Vraiment ? Exportez-la d’abord si vous voulez la garder.', 'Effacer et recommencer'))) return;
    game.newGame();
    game.tab = 'jour';
    game.toast('Nouvelle partie : votre étal vous attend au marché.', 'good');
  }
</script>

<section class="section" aria-labelledby="sv">
  <header><h2 id="sv">Sauvegarde</h2><span class="muted">La partie s’enregistre seule après chaque action</span></header>
  <button class="btn" onclick={save}>Sauvegarder maintenant</button>
</section>

<section class="section" aria-labelledby="ex">
  <header><h2 id="ex">Exporter</h2><span class="muted">Un code à garder ou à coller sur un autre appareil</span></header>
  <div class="row"><button class="btn" onclick={doExport}>Créer le code</button>{#if exported}<button class="btn primary" onclick={copy}>Copier</button>{/if}</div>
  {#if exported}<textarea bind:this={area} readonly rows="4" aria-label="Code de sauvegarde">{exported}</textarea>{/if}
</section>

<section class="section" aria-labelledby="im">
  <header><h2 id="im">Importer</h2></header>
  <textarea bind:value={incoming} rows="4" placeholder="Collez ici un code de sauvegarde" aria-label="Code à importer"></textarea>
  <button class="btn" onclick={doImport}>Importer</button>
</section>

<section class="section" aria-labelledby="ai">
  <header><h2 id="ai">Aide au plan</h2></header>
  <label class="field"><input type="checkbox" checked={game.state.settings.autoPlan} onchange={e => game.dispatch(st => setAutoPlan(st, (e.currentTarget as HTMLInputElement).checked))} /> Reprendre chaque jour le plan suggéré (avec le logiciel de caisse)</label>
</section>

<section class="section danger-zone" aria-labelledby="ng">
  <header><h2 id="ng">Nouvelle partie</h2></header>
  <p class="muted">Efface la partie en cours. Deux confirmations vous sont demandées.</p>
  <button class="btn danger" onclick={restart}>Recommencer de zéro</button>
</section>

<style>
  .row { display: flex; gap: 0.5rem; margin-bottom: 0.6rem; }
  textarea { width: 100%; box-sizing: border-box; margin-bottom: 0.6rem; font-family: var(--num); font-size: 0.85rem; padding: 0.5rem; border: 1px solid var(--line-strong); border-radius: var(--radius); background: var(--surface); color: inherit; word-break: break-all; }
  .danger-zone { border-color: color-mix(in srgb, var(--brick) 45%, var(--line)); }
</style>
