/* ==========================================================
   GerenteMax · Hub "Uma viagem, vários documentos" (pp. 4 e 6)
   Destaque: Viagem V-024 (Luís Eduardo Magalhães -> Barreiras)
   Fluxo real F113 (684) -> Abrir contrato -> Emitir CIOT -> Vincular ao MDF-e
   ========================================================== */
const Views = {};

Views.viagens = function (root) {
  const trips = scopedTrips();
  const docs = scopedDocs();
  const pendCount = docs.filter(d => d.status === 'pendencias' || d.status === 'rejeitada').length;
  const authCount = docs.filter(d => d.status === 'autorizada').length;

  root.innerHTML = `
    ${renderContextBanner()}
    <div class="page-head">
      <div>
        <div class="eyebrow">${icon('route', 13)} Desenho proposto · GerenteMax</div>
        <h1>Uma viagem, vários documentos</h1>
        <p class="sub">Reúna pedido, contrato de frete, CT-e, MDF-e, CIOT e NFS-e. Cada registro preserva seu emitente, ambiente, identificador e histórico independente.</p>
      </div>
      <div class="head-actions">
        <a href="#/central" class="btn ghost">${icon('grid', 15)}Ver Central & CRM</a>
        <a href="#/aceite" class="btn primary">${icon('badgeCheck', 15)}14 Casos de Aceite</a>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-tile dark"><small>Viagens no contexto</small><strong>${trips.length}</strong><em>${esc(getFilial().sigla)} · ${App.ambiente === 'simulacao' ? 'Simulação' : 'Produção'}</em></div>
      <div class="kpi-tile"><small>Documentos autorizados</small><strong>${authCount}</strong><em>CT-e, MDF-e, CIOT, NFS-e e NF-e</em></div>
      <div class="kpi-tile"><small>Com pendências / rejeição</small><strong>${pendCount}</strong><em>Bloqueios locais e retornos oficiais</em></div>
      <div class="kpi-tile"><small>Catálogo de campos</small><strong>${CATALOGO_TOTAL.toLocaleString('pt-BR')}</strong><em>5 esquemas oficiais (p. 14)</em></div>
    </div>

    ${trips.length ? `<div class="trip-card-list">
      ${trips.map(t => {
        const o = munByIbge(t.origemIbge), d = munByIbge(t.destinoIbge);
        const mdfe = t.docRefs.mdfe.map(findDoc).find(Boolean);
        const mVal = mdfe ? Validators.validateDoc(mdfe) : { blockers: [] };
        const hasF113 = mVal.blockers.some(b => b.rule === 'F113');
        const ciot = t.docRefs.ciot.map(findDoc).find(Boolean);
        return `<button type="button" class="trip-item" data-trip="${t.id}">
          <div class="trip-item-top">
            <div><span class="tag-model outline">${esc(t.id)}</span> <span class="status tone-${hasF113 ? 'warning' : 'success'}" style="margin-left:4px"><i></i>${hasF113 ? 'Pendência F113' : esc(t.statusViagem)}</span><h3 style="margin-top:8px">${esc(t.titulo)}</h3><small>${esc(t.operacao)}</small></div>
            ${icon('arrowRight', 18, 'muted')}
          </div>
          <div class="trip-route">${icon('mapPin', 14)}<span>${esc(o.nome)}, ${o.uf}</span>${icon('arrowRight', 14, 'muted')}<span>${esc(d.nome)}, ${d.uf}</span></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${t.docRefs.nfe.length ? `<span class="tag-model outline">${t.docRefs.nfe.length} NF-e</span>` : ''}
            ${t.docRefs.cte.length ? `<span class="tag-model outline">${t.docRefs.cte.length} CT-e</span>` : ''}
            ${t.docRefs.mdfe.length ? `<span class="tag-model outline">${t.docRefs.mdfe.length} MDF-e</span>` : ''}
            ${ciot ? `<span class="tag-model ${ciot.codigo ? '' : 'outline'}">${ciot.codigo ? 'CIOT emitido' : 'Contrato s/ CIOT'}</span>` : ''}
            ${t.docRefs.nfse.length ? `<span class="tag-model outline">${t.docRefs.nfse.length} NFS-e</span>` : ''}
          </div>
          <div class="trip-metrics">
            <div><small>Peso bruto</small><strong>${fmtNum(t.pesoKg)} kg</strong></div>
            <div><small>Mercadorias</small><strong>${fmtBRL(t.valorMercadorias)}</strong></div>
            <div><small>Prestação</small><strong>${fmtBRL(t.valorPrestacao)}</strong></div>
          </div>
        </button>`;
      }).join('')}
    </div>` : `<div class="card card-pad" style="text-align:center;padding:38px"><strong>Nenhuma viagem neste contexto (${esc(getFilial().sigla)} · ${App.ambiente})</strong><p class="muted" style="margin-top:4px">Troque a filial ou o ambiente no topo para visualizar as viagens isoladas.</p></div>`}`;

  $$('[data-trip]', root).forEach(el => el.onclick = () => location.hash = '#/viagem/' + el.dataset.trip);
};

Views.viagem = function (root, tripId) {
  const trip = findTrip(tripId) || scopedTrips()[0];
  if (!trip) { location.hash = '#/viagens'; return; }
  // Isolamento: se a viagem pertence a outra filial/ambiente, avisa e permite alternar
  if (trip.filialId !== App.filialId || trip.ambiente !== App.ambiente) {
    root.innerHTML = `${renderContextBanner()}<div class="card card-pad" style="text-align:center;padding:36px"><h2>Acesso cruzado bloqueado (Regra 14)</h2><p class="muted" style="margin:8px 0 16px">A viagem <strong>${esc(trip.id)}</strong> pertence a <strong>Filial ${trip.filialId} · ${trip.ambiente}</strong>. Troque o contexto no topo ou clique abaixo.</p><button class="btn primary" id="btnSwitchCtx">Trocar para Filial ${trip.filialId} (${trip.ambiente})</button></div>`;
    $('#btnSwitchCtx', root).onclick = () => { App.filialId = trip.filialId; App.ambiente = trip.ambiente; Router.go(); };
    return;
  }

  let step = trip.step || 5;
  const draw = () => {
    const o = munByIbge(trip.origemIbge), d = munByIbge(trip.destinoIbge);
    const nfes = trip.docRefs.nfe.map(findDoc).filter(Boolean);
    const ctes = trip.docRefs.cte.map(findDoc).filter(Boolean);
    const mdfes = trip.docRefs.mdfe.map(findDoc).filter(Boolean);
    const ciots = trip.docRefs.ciot.map(findDoc).filter(Boolean);
    const nfses = trip.docRefs.nfse.map(findDoc).filter(Boolean);
    const mdfe = mdfes[0];
    const ciot = ciots[0];
    const v = veiculoById(trip.veiculoId);
    const mot = motoristaById(trip.motoristaId);
    const mVal = mdfe ? Validators.validateDoc(mdfe) : { blockers: [] };
    const f113 = mVal.blockers.find(b => b.rule === 'F113');

    const stepsMeta = [
      [1, '01 Percurso'], [2, '02 Veículos'], [3, '03 Documentos'], [4, '04 Contratos'], [5, '05 Revisão']
    ];

    let bodyHtml = '';
    if (step === 1) {
      bodyHtml = `
        <div class="trip-kv"><small>Operação selecionada</small><strong>${esc(trip.operacao)}</strong></div>
        <div class="trip-kv"><small>Município de carregamento (IBGE)</small><strong>${esc(o.nome)}, ${o.uf} · ${o.ibge}</strong></div>
        <div class="trip-kv"><small>Município de descarregamento (IBGE)</small><strong>${esc(d.nome)}, ${d.uf} · ${d.ibge}</strong></div>
        <div class="callout info">${icon('info', 17)}<div><strong>Situação da viagem separada do status fiscal</strong><p>Status operacional atual: <strong>${esc(trip.statusViagem)}</strong>. Cada documento conserva seu próprio estado e protocolo.</p></div></div>`;
    } else if (step === 2) {
      bodyHtml = `
        <div class="trip-kv"><small>Veículo de tração</small><strong>${esc(v.placa)} · ${esc(v.tipo)} (${v.eixos} eixos)</strong></div>
        <div class="trip-kv"><small>Tara / Capacidade</small><strong>Tara ${fmtNum(v.tara)} kg · Cap. ${fmtNum(v.capKg)} kg · RNTRC ${esc(v.rntrc)}</strong></div>
        <div class="trip-kv"><small>Condutor vinculado</small><strong>${esc(mot.nome)} · CPF ${esc(mot.cpf)} · CNH ${esc(mot.cnh)}</strong></div>`;
    } else if (step === 3) {
      const docRow = doc => `<div class="trip-doc-row">
        <div class="trip-doc-l"><span class="tag-model outline">${DOCS[doc.type].sigla}</span><div><strong>${esc(docTitle(doc))}</strong><small>${esc(docPartyName(doc))} · ${fmtBRL(doc.valor)}</small></div></div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          ${STATUS_BADGE(doc.status, doc.type)}
          <button type="button" class="btn sm ghost" data-open-doc="${doc.id}">${icon('eye', 14)}Detalhes</button>
          <button type="button" class="btn sm ghost" data-print-doc="${doc.id}">${icon('printer', 14)}${DOCS[doc.type].aux}</button>
        </div>
      </div>`;
      bodyHtml = `
        <div class="trip-kv"><small>Agrupamento por município de descarga (Emissor Fácil · p. 4)</small><strong>${esc(d.nome)}, ${d.uf} · ${ctes.length} CT-e · ${nfes.length} NF-e de origem · ${nfses.length} NFS-e</strong></div>
        ${[...ctes, ...mdfes, ...nfes, ...nfses].map(docRow).join('') || '<p class="muted">Nenhum documento vinculado ainda.</p>'}
        <div class="callout info">${icon('info', 17)}<div><strong>Duas perguntas diferentes (p. 4)</strong><p>Cinco NF-e dentro de um único CT-e resultam em apenas <strong>1 DF-e</strong> diretamente relacionado no MDF-e (relevante para as regras F55a/301 e F55b/302).</p></div></div>`;
    } else if (step === 4) {
      bodyHtml = ciot ? `
        <div class="card card-pad" style="background:var(--cb-surface-2);box-shadow:inset 0 0 0 1px var(--cb-line)">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
            <div><strong style="font-size:16px">Contrato nº ${ciot.contratoNum || ciot.numero}</strong> <span class="status tone-${ciot.codigo ? 'success' : 'warning'}" style="margin-left:6px"><i></i>${ciot.codigo ? 'CIOT ' + ciot.codigo + '-' + ciot.verif : 'Sem CIOT'}</span></div>
            <button type="button" class="btn sm ghost" data-edit-doc="${ciot.id}">${icon('edit', 14)}Editar contrato</button>
          </div>
          <p class="muted" style="font-size:12.5px;margin-bottom:12px">Contratado (TAC): <strong>${esc(ciot.contratado?.nome)}</strong> · Frete: <strong>${fmtBRL(ciot.valor)}</strong> · Pagamento: <strong>${esc(ciot.meioPagamento)}</strong> (${ciot.indPag === '1' ? 'A prazo' : 'À vista'})</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${!ciot.codigo
              ? `<button type="button" class="btn primary" id="btnEmitirCiot">${icon('shield', 15)}Emitir CIOT</button>`
              : `<button type="button" class="btn ghost" id="btnConsultarCiot">${icon('search', 15)}Consultar registro</button>
                 ${mdfe && mdfe.infCIOT?.codigo !== ciot.codigo
                   ? `<button type="button" class="btn primary" id="btnVincularCiot">${icon('link', 15)}Vincular ao MDF-e compatível</button>`
                   : mdfe ? `<span class="status tone-success"><i></i>Vinculado ao ${esc(docTitle(mdfe))}</span>` : ''}`}
            <button type="button" class="btn ghost" data-print-doc="${ciot.id}">${icon('printer', 15)}Imprimir contrato / CIOT</button>
          </div>
        </div>`
        : `<div class="callout info">${icon('info', 17)}<div><strong>Sem contrato de frete terceirizado</strong><p>Esta viagem não exige contratação CIOT (ou trata-se de carga própria sem tpTransp — Caso 05).</p></div><a href="#/editor/ciot" class="btn sm ghost">Novo contrato</a></div>`;
    } else {
      // Step 5: Revisão (idêntico ao desenho proposto p. 6!)
      bodyHtml = `
        <h3 style="font-size:18px;font-weight:700">Revisar a viagem</h3>
        <div class="trip-kv"><small>Operação selecionada</small><strong>${esc(trip.operacao)}</strong></div>
        <div class="trip-kv"><small>Carregamento e descarga</small><strong>${esc(o.nome)}, ${o.uf} → ${esc(d.nome)}, ${d.uf}</strong></div>
        <div class="trip-kv"><small>Documentos por município</small><strong>${esc(d.nome)} · ${ctes.length} CT-e · ${nfes.length} NF-e de origem${nfses.length ? ` · ${nfses.length} NFS-e` : ''}</strong></div>
        ${f113
          ? `<div class="callout danger">${icon('alert', 18)}<div><strong>${esc(f113.title)}.</strong><p>${esc(f113.msg)}</p><small>${esc(f113.origin)}, código ${esc(f113.code)}.</small></div><button type="button" class="btn sm danger" id="btnGoContract">Abrir contrato</button></div>`
          : mdfe
            ? `<div class="callout success">${icon('checkCircle', 18)}<div><strong>Manifesto pronto para transmissão</strong><p>Todas as validações locais do MDF-e (${esc(docTitle(mdfe))}) foram atendidas.</p></div><button type="button" class="btn sm primary" data-edit-doc="${mdfe.id}">Abrir MDF-e</button></div>`
            : `<div class="callout success">${icon('checkCircle', 18)}<div><strong>Sem pendências bloqueantes</strong><p>Todos os documentos da viagem estão consistentes neste ambiente.</p></div></div>`}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
          ${mdfe ? `<button type="button" class="btn ghost" data-edit-doc="${mdfe.id}">${icon('edit', 14)}Editar ${esc(docTitle(mdfe))}</button>` : ''}
          ${ctes[0] ? `<button type="button" class="btn ghost" data-print-doc="${ctes[0].id}">${icon('printer', 14)}Imprimir DACTE</button>` : ''}
          ${nfes[0] ? `<button type="button" class="btn ghost" data-print-doc="${nfes[0].id}">${icon('printer', 14)}Imprimir DANFE</button>` : ''}
        </div>`;
    }

    root.innerHTML = `
      ${renderContextBanner()}
      <div style="margin-bottom:10px"><a href="#/viagens" class="btn sm ghost">${icon('arrowLeft', 14)}Voltar às viagens</a></div>
      <div class="card" style="overflow:hidden">
        <div class="trip-banner">
          <h2>${esc(trip.titulo)}</h2>
          <div class="trip-banner-r">
            <span>${trip.ambiente === 'simulacao' ? 'SIMULAÇÃO' : 'PRODUÇÃO'}</span>
            <span>·</span>
            <span>${esc(getFilial().sigla)}</span>
          </div>
        </div>
        <div class="trip-steps" role="tablist">
          ${stepsMeta.map(([n, l]) => `<button type="button" role="tab" aria-selected="${step === n}" class="tstep ${step === n ? 'active' : ''}" data-step="${n}">${l}</button>`).join('')}
        </div>
        <div class="trip-grid">
          <div class="trip-main">${bodyHtml}</div>
          <aside class="trip-summary">
            <strong style="font-size:15px">Resumo</strong>
            <div class="trip-sum-row"><strong class="lg">${fmtNum(trip.pesoKg)} kg</strong><small>Peso bruto da carga</small></div>
            <div class="trip-sum-row"><strong>${fmtBRL(trip.valorMercadorias)}</strong><small>Mercadorias</small></div>
            <div class="trip-sum-row"><strong>${fmtBRL(trip.valorPrestacao)}</strong><small>Prestação</small></div>
            ${f113
              ? `<button type="button" class="btn primary block" id="btnSideContract">Abrir contrato</button>`
              : ciot && !ciot.codigo
                ? `<button type="button" class="btn primary block" id="btnSideContract">Emitir CIOT</button>`
                : mdfe
                  ? `<button type="button" class="btn primary block" data-open-doc="${mdfe.id}">Abrir MDF-e</button>`
                  : `<a href="#/central" class="btn primary block">Ver documentos</a>`}
          </aside>
        </div>
      </div>`;

    $$('[data-step]', root).forEach(b => b.onclick = () => { step = Number(b.dataset.step); draw(); });
    const goContract = () => { step = 4; draw(); };
    if ($('#btnGoContract', root)) $('#btnGoContract', root).onclick = goContract;
    if ($('#btnSideContract', root)) $('#btnSideContract', root).onclick = goContract;
    $$('[data-open-doc]', root).forEach(b => b.onclick = () => openDocModal(findDoc(b.dataset.openDoc)));
    $$('[data-print-doc]', root).forEach(b => b.onclick = () => openPrintModal(findDoc(b.dataset.printDoc), 'thermal'));
    $$('[data-edit-doc]', root).forEach(b => b.onclick = () => { const doc = findDoc(b.dataset.editDoc); location.hash = `#/editor/${doc.type}/${doc.id}`; });

    if ($('#btnEmitirCiot', root)) $('#btnEmitirCiot', root).onclick = () => {
      if (App.perfil === 'auditor') { toast({ title: 'Perfil Auditor', msg: 'Ação bloqueada no modo somente leitura.', tone: 'warning' }); return; }
      const val = Validators.validateDoc(ciot);
      if (val.blockers.length) { toast({ title: 'Pendência no contrato CIOT', msg: val.blockers[0].title, tone: 'danger' }); return; }
      ciot.codigo = '849201736451';
      ciot.verif = '9104';
      ciot.protocolo = 'ANTT202600009912';
      ciot.status = 'autorizada';
      ciot.avisoTransportador = 'CIOT confirmado antes da partida (Portaria SUROC 6). Vincule ao MDF-e antes de iniciar o trânsito.';
      ciot.timeline.push({ t: new Date(), title: 'CIOT registrado na ANTT (Simulação)', desc: `Código ${ciot.codigo}-${ciot.verif}`, tone: 'success' });
      toast({ title: 'CIOT emitido com sucesso!', msg: `Código ${ciot.codigo}-${ciot.verif} · Agora vincule ao MDF-e.` });
      draw();
    };

    if ($('#btnConsultarCiot', root)) $('#btnConsultarCiot', root).onclick = () => openDocModal(ciot);

    if ($('#btnVincularCiot', root)) $('#btnVincularCiot', root).onclick = () => {
      mdfe.infCIOT = { codigo: ciot.codigo, verif: ciot.verif, respDoc: getFilial().cnpj };
      mdfe.status = Validators.validateDoc(mdfe).blockers.length ? 'pendencias' : 'pronto';
      mdfe.timeline.push({ t: new Date(), title: `CIOT ${ciot.codigo} vinculado`, desc: 'Revalidação local executada — regra F113 resolvida.', tone: 'success' });
      toast({ title: 'CIOT vinculado ao MDF-e!', msg: 'Pendência F113 (684) removida. MDF-e pronto para transmissão.' });
      step = 5;
      draw();
    };
  };
  draw();
};
