/* ==========================================================
   GerenteMax · Shell (Dock flutuante + Topbar contextual + Tema)
   ========================================================== */
const PALETTES = [
  { id: 'mono', label: 'Mono (Preto & Branco)', sw: ['#121212', '#efefed', '#ffffff', '#676764'] },
  { id: 'pastel', label: 'Pastel', sw: ['#2a6f9a', '#a9d2f1', '#a7e1ca', '#f6b4a3'] },
  { id: 'ocean', label: 'Ocean', sw: ['#173f5f', '#9fcbef', '#9fdce0', '#e4ebf0'] },
  { id: 'sage', label: 'Sage', sw: ['#2f6b4f', '#bfe0c4', '#ece2a8', '#e9ebe4'] }
];

function applyTheme(theme, palette) {
  const html = document.documentElement;
  if (theme) { html.dataset.theme = theme; try { localStorage.setItem('gm-theme', theme); } catch {} }
  if (palette) { html.dataset.palette = palette; try { localStorage.setItem('gm-palette', palette); } catch {} }
}

function loadSavedAppearance() {
  try {
    const t = localStorage.getItem('gm-theme') || 'light';
    const p = localStorage.getItem('gm-palette') || 'mono';
    applyTheme(t, p);
  } catch {
    applyTheme('light', 'mono');
  }
}

function renderContextBanner() {
  const f = getFilial();
  const isSim = App.ambiente === 'simulacao';
  const s = SERIES[App.filialId][App.ambiente];
  return `<div class="ctx-banner ${isSim ? 'is-sim' : 'is-prod'}">
    <div class="ctx-banner-l">
      <span class="ctx-dot ${isSim ? 'sim' : 'prod'}"></span>
      <strong>${isSim ? 'SIMULAÇÃO / HOMOLOGAÇÃO' : 'PRODUÇÃO (DEMO)'}</strong>
      <span class="muted">·</span>
      <span><strong>${esc(f.sigla)}</strong> · ${esc(f.cidade)}/${f.uf} (CNPJ <code class="mono">${esc(f.cnpj)}</code>)</span>
      <span class="muted">·</span>
      <span class="muted">Séries: CT-e S${s.cte.serie} · MDF-e S${s.mdfe.serie} · NF-e S${s.nfe.serie} · NFS-e S${s.nfse.serie}</span>
    </div>
    <span class="tag-model outline">Perfil: ${esc(PERFIS[App.perfil].label)} · Regras ${App.versaoRegras}</span>
  </div>`;
}

function renderShell() {
  const route = App.activeRoute;
  const f = getFilial();
  const isSim = App.ambiente === 'simulacao';
  const isDark = document.documentElement.dataset.theme === 'dark';

  const navItems = [
    { id: 'viagens', hash: '#/viagens', icon: 'route', label: 'Viagens' },
    { id: 'central', hash: '#/central', icon: 'grid', label: 'Central' },
    { id: 'aceite', hash: '#/aceite', icon: 'badgeCheck', label: 'Aceite (14)' },
    { id: 'config', hash: '#/config', icon: 'settings', label: 'Configurações' }
  ];

  $('#dock').innerHTML = `<div class="dock-inner">
    <a href="#/viagens" class="dock-brand" title="GerenteMax Fiscal">${icon('logo', 20)}</a>
    <div class="dock-group">
      ${navItems.map(n => `<a href="${n.hash}" class="cb-dock-btn" ${route === n.id || (n.id === 'viagens' && route === 'viagem') ? 'aria-current="page"' : ''}>${icon(n.icon, 19)}<span class="cb-tipr">${n.label}</span></a>`).join('')}
    </div>
    <div class="dock-sep"></div>
    <div class="dock-group dock-hide-mobile">
      <button type="button" class="cb-dock-btn" id="dockNewBtn" title="Nova emissão">${icon('plus', 19)}<span class="cb-tipr">Nova emissão</span></button>
    </div>
    <div class="dock-group dock-util">
      <button type="button" class="cb-dock-btn" id="dockPalBtn" title="Paleta de cores">${icon('palette', 18)}<span class="cb-tipr">Paleta</span></button>
      <button type="button" class="cb-dock-btn" id="dockThemeBtn" title="Alternar tema">${icon(isDark ? 'sun' : 'moon', 18)}<span class="cb-tipr">${isDark ? 'Tema claro' : 'Tema escuro'}</span></button>
    </div>
  </div>`;

  const counts = {};
  DOC_ORDER.forEach(t => { counts[t] = scopedDocs(t).length; });

  $('#topbar').innerHTML = `
    <div class="tb-left">
      <button type="button" class="ctx-pill" id="btnFilial">
        ${icon('building', 15)}
        <div><small>GerenteMax</small><strong>${esc(f.sigla)} · ${f.uf}</strong></div>
        ${icon('chevDown', 13, 'muted')}
      </button>
      <button type="button" class="ctx-pill" id="btnAmb">
        <span class="ctx-dot ${isSim ? 'sim' : 'prod'}"></span>
        <div><small>Ambiente</small><strong>${isSim ? 'Simulação' : 'Produção'}</strong></div>
        ${icon('chevDown', 13, 'muted')}
      </button>
    </div>

    <nav class="pill-tabs" aria-label="Documentos fiscais">
      <div class="pill-track">
        <a href="#/viagens" class="pill-tab ${route === 'viagens' || route === 'viagem' ? 'active' : ''}">Viagens</a>
        <a href="#/central" class="pill-tab ${route === 'central' ? 'active' : ''}">Central</a>
        ${DOC_ORDER.map(t => `<a href="#/docs/${t}" class="pill-tab ${route === 'docs-' + t ? 'active' : ''}">${DOCS[t].sigla}<span class="pt-badge">${counts[t]}</span></a>`).join('')}
        <a href="#/aceite" class="pill-tab ${route === 'aceite' ? 'active' : ''}">Aceite</a>
      </div>
    </nav>

    <div class="tb-right">
      <button type="button" class="tb-search" id="btnSearch">${icon('search', 15)}<span>Buscar…</span><kbd>Ctrl K</kbd></button>
      <button type="button" class="ctx-pill" id="btnPerfil">
        ${icon('user', 15)}
        <div><small>Perfil</small><strong>${esc(PERFIS[App.perfil].label)}</strong></div>
      </button>
    </div>`;

  // Eventos do shell
  $('#btnSearch').onclick = () => Palette.open();
  $('#dockThemeBtn').onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    renderShell();
  };
  $('#dockPalBtn').onclick = e => UI.menu(e.currentTarget, [
    { header: 'Paleta visual' },
    ...PALETTES.map(p => ({
      label: p.label,
      active: (document.documentElement.dataset.palette || 'mono') === p.id,
      onClick: () => { applyTheme(null, p.id); toast({ title: `Paleta ${p.label}`, tone: 'info', duration: 1800 }); }
    }))
  ], { align: 'left', width: 230 });

  $('#dockNewBtn').onclick = e => UI.menu(e.currentTarget, [
    { header: 'Abrir editor fiscal' },
    ...DOC_ORDER.map(t => ({ label: `Novo ${DOCS[t].sigla}`, hint: DOCS[t].modelo, icon: DOCS[t].icon, onClick: () => location.hash = '#/editor/' + t }))
  ], { align: 'left', width: 240 });

  $('#btnFilial').onclick = e => UI.menu(e.currentTarget, [
    { header: 'Trocar filial (isola séries e documentos)' },
    ...Object.values(FILIAIS).map(fil => ({
      label: `${fil.sigla} · ${fil.cidade}/${fil.uf}`,
      hint: `CNPJ ${fil.cnpj}`,
      icon: 'building',
      active: App.filialId === fil.id,
      onClick: () => {
        if (App.filialId === fil.id) return;
        App.filialId = fil.id;
        toast({ title: `Filial alterada: ${fil.sigla}`, msg: 'Séries, viagens e documentos isolados.', tone: 'info' });
        Router.go();
      }
    }))
  ], { align: 'left', width: 280 });

  $('#btnAmb').onclick = e => UI.menu(e.currentTarget, [
    { header: 'Ambiente fiscal (nunca mistura documentos)' },
    {
      label: 'Simulação / Homologação', hint: 'Testes locais sem valor fiscal', icon: 'shield',
      active: App.ambiente === 'simulacao',
      onClick: () => { App.ambiente = 'simulacao'; toast({ title: 'Ambiente: Simulação', msg: 'Documentos marcados como sem valor fiscal.', tone: 'info' }); Router.go(); }
    },
    {
      label: 'Produção (Demonstração)', hint: 'Séries e documentos de produção separados', icon: 'server',
      active: App.ambiente === 'producao',
      onClick: () => { App.ambiente = 'producao'; toast({ title: 'Ambiente: Produção (Demo)', msg: 'Exibindo exclusivamente registros de produção.', tone: 'warning' }); Router.go(); }
    }
  ], { align: 'left', width: 290 });

  $('#btnPerfil').onclick = e => UI.menu(e.currentTarget, [
    { header: 'Perfil de acesso (p. 12)' },
    ...Object.values(PERFIS).map(pf => ({
      label: pf.label, hint: pf.desc, icon: pf.id === 'auditor' ? 'lock' : 'user',
      active: App.perfil === pf.id,
      onClick: () => { App.perfil = pf.id; toast({ title: `Perfil: ${pf.label}`, msg: pf.desc, tone: 'info' }); Router.go(); }
    }))
  ], { align: 'right', width: 290 });
}
