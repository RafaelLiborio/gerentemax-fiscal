/* ==========================================================
   GerenteMax · Roteador hash e inicialização
   ========================================================== */
const Router = {
  go() {
    const raw = (location.hash || '#/viagem/V-024').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean);
    const page = parts[0] || 'viagens';
    const root = $('#view');

    if (page === 'docs' && parts[1]) {
      App.activeRoute = 'docs-' + parts[1];
      renderShell();
      Views.docs(root, parts[1]);
    } else if (page === 'viagem' && parts[1]) {
      App.activeRoute = 'viagem';
      renderShell();
      Views.viagem(root, parts[1]);
    } else if (page === 'viagens') {
      App.activeRoute = 'viagens';
      renderShell();
      Views.viagens(root);
    } else if (page === 'editor' && parts[1]) {
      App.activeRoute = 'docs-' + parts[1];
      renderShell();
      Views.editor(root, parts[1], parts[2] || null);
    } else if (page === 'central') {
      App.activeRoute = 'central';
      renderShell();
      Views.central(root);
    } else if (page === 'aceite') {
      App.activeRoute = 'aceite';
      renderShell();
      Views.aceite(root);
    } else if (page === 'config') {
      App.activeRoute = 'config';
      renderShell();
      Views.config(root);
    } else {
      App.activeRoute = 'viagens';
      renderShell();
      Views.viagens(root);
    }
    root.scrollTop = 0;
    window.scrollTo(0, 0);
  }
};

window.addEventListener('hashchange', () => Router.go());
App.onDataChange = () => Router.go();

loadSavedAppearance();
if (!location.hash) location.hash = '#/viagem/V-024';
Router.go();
