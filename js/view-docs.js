/* ==========================================================
   GerenteMax · Central (Guia + CRM + Lista Fiscal Unificada),
   Listas por modelo e Modal centralizado de detalhes do documento
   ========================================================== */
const ActiveDocModal = { doc: null, redraw: null, ref: null };

function openDocModal(d) {
  if (!d) return;
  if (ActiveDocModal.ref && !ActiveDocModal.ref.closed) ActiveDocModal.ref.close();
  const D = DOCS[d.type];
  let tab = 'resumo';

  const draw = modalEl => {
    const val = Validators.validateDoc(d);
    const payload = Validators.buildPayload(d);
    const isReadOnly = App.perfil === 'auditor';

    let tabBody = '';
    if (tab === 'resumo') {
      tabBody = `
        <div class="fgrid">
          <div class="trip-kv col-6"><small>Filial / Emitente</small><strong>${esc((d.emitente || getFilial()).sigla)} · ${esc((d.emitente || getFilial()).cnpj)}</strong></div>
          <div class="trip-kv col-6"><small>Ambiente / Série / Versão</small><strong>${d.ambiente === 'simulacao' ? 'Simulação' : 'Produção'} · S${d.serie} · v${d.versao || 1}</strong></div>
          <div class="trip-kv col-6"><small>Parte principal</small><strong>${esc(docPartyName(d))}</strong></div>
          <div class="trip-kv col-6"><small>Valor total</small><strong>${fmtBRL(d.valor)}</strong></div>
        </div>
        ${val.rejections.map(x => `<div class="callout danger">${icon('xCircle', 17)}<div><strong>${esc(x.title)}</strong><p>${esc(x.msg)}</p><small>${esc(x.origin)}</small></div></div>`).join('')}
        ${val.blockers.map(x => `<div class="callout warning">${icon('alert', 17)}<div><strong>${esc(x.title)}</strong><p>${esc(x.msg)}</p><small>${esc(x.origin)}${x.code ? `, código ${x.code}` : ''}</small></div></div>`).join('')}
        ${d.type === 'ciot' && d.avisoTransportador ? `<div class="callout info">${icon('info', 17)}<div><strong>AvisoTransportador (ANTT)</strong><p>${esc(d.avisoTransportador)}</p></div></div>` : ''}`;
    } else if (tab === 'timeline') {
      tabBody = `<div class="timeline">${(d.timeline || []).map(ev => `<div class="tl-row"><span class="tl-dot tone-${ev.tone || 'neutral'}"></span><div class="tl-body"><strong>${esc(ev.title)}</strong><small>${esc(ev.desc)}</small><time>${fmtDT(ev.t)}</time></div></div>`).join('')}</div>`;
    } else if (tab === 'xml') {
      tabBody = `<div class="xml-box"><div class="xml-head"><span>${esc(payload.filename)}</span><button type="button" class="btn sm ghost" style="color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)" data-dm="copyxml">${icon('copy', 13)}Copiar</button></div><pre>${esc(payload.text)}</pre></div>`;
    }

    modalEl.innerHTML = `
      <div class="modal-head">
        <div class="modal-ic">${icon(D.icon, 19)}</div>
        <div class="modal-titles"><h3>${esc(docTitle(d))}</h3><p>${esc(D.nome)} · ${esc(D.modelo)}</p></div>
        <button type="button" class="icon-btn" data-close aria-label="Fechar">${icon('x', 18)}</button>
      </div>
      <div class="modal-body">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          ${STATUS_BADGE(d.status, d.type)}
          <span class="muted" style="font-size:12px">${icon('clock', 13)} Emitido em ${fmtDT(d.emissao)}</span>
        </div>
        <div class="key-card">
          <div><small>${d.type === 'ciot' ? 'Código CIOT (12+4)' : 'Chave de acesso'}</small><code class="mono">${esc(d.type === 'ciot' ? (d.codigo ? `${d.codigo}-${d.verif}` : 'Sem CIOT') : fmtChave(d.chave))}</code>${d.protocolo ? `<small style="margin-top:4px">Protocolo: ${esc(d.protocolo)}</small>` : ''}</div>
          <button type="button" class="icon-btn bordered" data-dm="copykey" title="Copiar">${icon('copy', 15)}</button>
        </div>
        <div class="tabs">
          <button type="button" class="${tab === 'resumo' ? 'active' : ''}" data-dmt="resumo">Resumo</button>
          <button type="button" class="${tab === 'timeline' ? 'active' : ''}" data-dmt="timeline">Linha do tempo</button>
          <button type="button" class="${tab === 'xml' ? 'active' : ''}" data-dmt="xml">${payload.lang.toUpperCase()}</button>
        </div>
        <div style="min-width:0;width:100%">${tabBody}</div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn ghost" data-dm="print-t">${icon('printer', 15)}Térmica (80mm)</button>
        <button type="button" class="btn ghost" data-dm="print-a4">${icon('fileText', 15)}Folha A4 (${esc(D.aux)})</button>
        ${!isReadOnly && d.status !== 'autorizada' && d.status !== 'cancelada' && d.status !== 'encerrado'
          ? `<button type="button" class="btn soft" data-dm="edit">${icon('edit', 15)}Editar</button>` : ''}
        ${!isReadOnly && (d.type === 'mdfe' || d.type === 'ciot') && d.status === 'autorizada'
          ? `<button type="button" class="btn primary" data-dm="encerrar">${icon('flag', 15)}Encerrar</button>` : ''}
        ${!isReadOnly && d.status === 'aguardando_consulta'
          ? `<button type="button" class="btn primary" data-dm="consultar">${icon('refresh', 15)}Consultar resultado</button>` : ''}
        ${!isReadOnly && d.status === 'autorizada'
          ? `<button type="button" class="btn danger-soft" data-dm="cancelar">${icon('ban', 15)}Cancelar</button>` : ''}
      </div>`;
  };

  let mEl = null;
  const ref = Modal.open({
    hideHeader: true,
    size: 'lg doc-modal',
    onMount(m) {
      mEl = m;
      m.addEventListener('click', async e => {
        const t = e.target.closest('[data-dmt]');
        if (t) { tab = t.dataset.dmt; draw(mEl); return; }
        const a = e.target.closest('[data-dm]');
        if (!a) return;
        const k = a.dataset.dm;
        if (k === 'copykey') copyText(d.type === 'ciot' ? (d.codigo || '') : d.chave, 'Chave copiada');
        if (k === 'copyxml') copyText(Validators.buildPayload(d).text, 'Payload copiado');
        if (k === 'print-t') openPrintModal(d, 'thermal');
        if (k === 'print-a4') openPrintModal(d, 'a4');
        if (k === 'edit') { ref.close(); location.hash = `#/editor/${d.type}/${d.id}`; }
        if (k === 'encerrar') {
          const ok = await Modal.confirm({ title: `Encerrar ${docTitle(d)}`, msg: `Registrar evento de encerramento em ${getFilial().cidade}/${getFilial().uf} (${getFilial().ibge}) com data e protocolo reais?`, confirmLabel: 'Encerrar' });
          if (ok) {
            d.status = 'encerrado';
            d.timeline.push({ t: new Date(), title: 'Evento de encerramento homologado', desc: `Município ${getFilial().cidade}/${getFilial().uf}`, tone: 'neutral' });
            toast({ title: `${D.sigla} encerrado`, msg: 'Histórico preservado separadamente.' });
            draw(mEl); App.onDataChange && App.onDataChange();
          }
        }
        if (k === 'consultar') {
          d.status = 'autorizada';
          d.protocolo = '22926' + String(Date.now()).slice(-10);
          d.timeline.push({ t: new Date(), title: 'Resultado recuperado sem nova numeração', desc: `Protocolo ${d.protocolo}`, tone: 'success' });
          toast({ title: 'Autorização recuperada!', msg: `Protocolo ${d.protocolo} · mesma tentativa lógica.` });
          draw(mEl); App.onDataChange && App.onDataChange();
        }
        if (k === 'cancelar') {
          const ok = await Modal.confirm({ title: `Cancelar ${docTitle(d)}`, msg: 'O conteúdo autorizado fica congelado no histórico e o cancelamento é registrado como evento.', confirmLabel: 'Cancelar documento', danger: true });
          if (ok) {
            d.status = 'cancelada';
            d.timeline.push({ t: new Date(), title: 'Cancelamento homologado', desc: 'Evento registrado na linha do tempo.', tone: 'danger' });
            toast({ title: `${D.sigla} cancelado`, tone: 'warning' });
            draw(mEl); App.onDataChange && App.onDataChange();
          }
        }
      });
      draw(mEl);
    },
    onClose() { if (ActiveDocModal.ref === ref) { ActiveDocModal.doc = null; ActiveDocModal.ref = null; } }
  });
  ActiveDocModal.doc = d;
  ActiveDocModal.redraw = () => mEl && draw(mEl);
  ActiveDocModal.ref = ref;
}

/* ---------------- Central: Guia + CRM Parcial + Lista Fiscal Unificada ---------------- */
Views.central = function (root) {
  let fModel = '', fStatus = '', fQ = '', fPlaca = '', fCiot = '';

  const render = () => {
    const docs = scopedDocs();
    const opps = OPORTUNIDADES.filter(o => o.filialId === App.filialId);
    const filtered = docs.filter(d => {
      if (fModel && d.type !== fModel) return false;
      if (fStatus && d.status !== fStatus) return false;
      if (fQ) {
        const hay = norm(`${docTitle(d)} ${docPartyName(d)} ${d.chave || ''} ${d.codigo || ''}`);
        if (!hay.includes(norm(fQ))) return false;
      }
      if (fPlaca) {
        const pl = d.veiculoId ? veiculoById(d.veiculoId).placa : '';
        if (!norm(pl).includes(norm(fPlaca))) return false;
      }
      if (fCiot) {
        const c = d.codigo || d.infCIOT?.codigo || '';
        if (!norm(c).includes(norm(fCiot))) return false;
      }
      return true;
    });

    root.innerHTML = `
      ${renderContextBanner()}
      <div class="page-head">
        <div>
          <div class="eyebrow">${icon('grid', 13)} Guia de produto · Versão 1.0</div>
          <h1>Qual fluxo abrir?</h1>
          <p class="sub">Do pedido no CRM ao rascunho fiscal, com validação local antes do envio e histórico separado por filial e ambiente.</p>
        </div>
        <div class="head-actions"><a href="#/viagens" class="btn primary">${icon('route', 15)}Abrir Viagem V-024</a></div>
      </div>

      <div class="guide-grid">
        ${DOC_ORDER.map(t => `<a href="#/editor/${t}" class="guide-card">
          <div style="display:flex;justify-content:space-between;align-items:center"><span class="tag-model">${DOCS[t].sigla}</span>${icon(DOCS[t].icon, 16, 'muted')}</div>
          <strong>${esc(DOCS[t].modelo)}</strong>
          <p>${esc(DOCS[t].decisao)}</p>
          <span style="font-size:12px;font-weight:700;display:inline-flex;align-items:center;gap:4px">Abrir editor ${icon('arrowRight', 13)}</span>
        </a>`).join('')}
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-head">
          <div><h2>Do CRM ao rascunho fiscal (Faturamento parcial · p. 2)</h2><p>Preserve o vínculo com o negócio e visualize a quantidade restante para faturar.</p></div>
        </div>
        <div class="crm-grid">
          ${opps.length ? opps.map(op => {
            const cli = pessoaById(op.clienteId);
            const rest = op.itens.reduce((s, it) => s + (it.qtdTotal - it.qtdFaturada), 0);
            return `<div class="crm-card">
              <div style="display:flex;justify-content:space-between;align-items:center"><span class="tag-model outline">${esc(op.id)}</span><small>${esc(op.vendedor)}</small></div>
              <h4>${esc(op.titulo)}</h4>
              <small>${esc(cli.nome)} · ${esc(cli.cidade)}/${cli.uf}</small>
              <div style="font-size:12px;color:var(--cb-muted)">Saldo disponível: <strong>${fmtNum(rest)} un.</strong> em ${op.itens.length} item(ns)</div>
              <button type="button" class="btn sm primary" data-faturar="${op.id}">${icon('fileText', 14)}Faturar oportunidade</button>
            </div>`;
          }).join('') : '<p class="muted">Nenhuma oportunidade aberta para esta filial.</p>'}
        </div>
      </div>

      <div class="card" style="overflow:hidden">
        <div class="card-head">
          <div><h2>Lista fiscal unificada</h2><p>Filtros por modelo, situação, cliente/chave, placa e CIOT (p. 6).</p></div>
          <span class="tag-model outline">${filtered.length} registro(s)</span>
        </div>
        <div class="filters">
          <div class="input sm grow">${icon('search', 14)}<input id="fq" placeholder="Buscar número, cliente ou chave…" value="${esc(fQ)}"></div>
          <div class="f-item" id="fMod"></div>
          <div class="f-item" id="fSt"></div>
          <div class="input sm" style="width:128px"><input id="fPl" placeholder="Placa…" value="${esc(fPlaca)}"></div>
          <div class="input sm" style="width:138px"><input id="fCi" placeholder="CIOT…" value="${esc(fCiot)}"></div>
          <button type="button" class="btn sm ghost" id="fClear">${icon('rotate', 13)}Limpar</button>
        </div>
        <div class="table-scroll">
          <table class="tbl">
            <thead><tr><th>Modelo / Nº</th><th>Parte</th><th>Emissão</th><th class="num">Valor</th><th>Pendência</th><th>Situação</th></tr></thead>
            <tbody>
              ${filtered.map(d => {
                const val = Validators.validateDoc(d);
                const pend = val.rejections[0] ? `${val.rejections[0].rule} (${val.rejections[0].code})` : val.blockers[0] ? `${val.blockers[0].rule} (${val.blockers[0].code})` : '—';
                return `<tr data-od="${d.id}">
                  <td data-label="Modelo"><div class="cell-2"><strong>${DOCS[d.type].sigla} · ${esc(docTitle(d))}</strong><small>Série ${d.serie}</small></div></td>
                  <td data-label="Parte"><div class="cell-party">${avatar(docPartyName(d))}<div><strong>${esc(docPartyName(d))}</strong><small>${esc(munByIbge(d.origem || d.munIni || getFilial().ibge).uf)}</small></div></div></td>
                  <td data-label="Emissão">${fmtDate(d.emissao)}</td>
                  <td class="num" data-label="Valor"><strong>${fmtBRL(d.valor)}</strong></td>
                  <td data-label="Pendência"><small class="${pend === '—' ? 'faint' : ''}" style="font-weight:700">${esc(pend)}</small></td>
                  <td data-label="Situação">${STATUS_BADGE(d.status, d.type)}</td>
                </tr>`;
              }).join('') || '<tr><td colspan="6" style="text-align:center;padding:28px" class="muted">Nenhum documento encontrado com os filtros atuais.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;

    $('#fMod', root).innerHTML = UI.select({ cls: 'sm', value: fModel, options: [{ value: '', label: 'Todos os modelos' }, ...DOC_ORDER.map(t => ({ value: t, label: DOCS[t].sigla }))], onChange: v => { fModel = v; render(); } });
    $('#fSt', root).innerHTML = UI.select({ cls: 'sm', value: fStatus, options: [{ value: '', label: 'Todas as situações' }, ...Object.entries(STATUS).map(([k, s]) => ({ value: k, label: s.label }))], onChange: v => { fStatus = v; render(); } });
    $('#fq', root).addEventListener('change', e => { fQ = e.target.value; render(); });
    $('#fPl', root).addEventListener('change', e => { fPlaca = e.target.value; render(); });
    $('#fCi', root).addEventListener('change', e => { fCiot = e.target.value; render(); });
    $('#fClear', root).onclick = () => { fModel = fStatus = fQ = fPlaca = fCiot = ''; render(); };
    $$('[data-od]', root).forEach(tr => tr.onclick = () => openDocModal(findDoc(tr.dataset.od)));
    $$('[data-faturar]', root).forEach(b => b.onclick = () => openFaturarModal(OPORTUNIDADES.find(o => o.id === b.dataset.faturar)));
  };
  render();
};

function openFaturarModal(op) {
  if (!op) return;
  const qty = op.itens.map(it => it.qtdTotal - it.qtdFaturada);
  const body = `<p class="muted" style="font-size:12.5px">Escolha a quantidade a faturar agora. O saldo restante permanece disponível na oportunidade <strong>${esc(op.id)}</strong>.</p>
    ${op.itens.map((it, i) => `<div class="ed-item"><div class="ed-item-top"><strong>${esc(it.xProd)}</strong><small class="muted">Restante: ${it.qtdTotal - it.qtdFaturada} ${it.uCom}</small></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <span class="muted" style="font-size:12px">Valor un.: ${fmtBRL(it.vUnCom)}</span>
        <div class="input sm" style="width:110px"><input type="number" min="0" max="${it.qtdTotal - it.qtdFaturada}" value="${qty[i]}" data-fq="${i}"></div>
      </div></div>`).join('')}`;
  Modal.open({
    title: `Faturar oportunidade ${op.id}`,
    subtitle: 'Gera rascunho de NF-e vinculado ao negócio (não transmite automaticamente)',
    icon: 'fileText', size: 'md', body,
    actions: [
      { label: 'Cancelar' },
      { label: 'Gerar rascunho NF-e', kind: 'primary', onClick: () => {
        const chosen = op.itens.map((it, i) => ({ it, q: Math.max(0, Math.min(it.qtdTotal - it.qtdFaturada, Number(qty[i] || 0))) })).filter(x => x.q > 0);
        if (!chosen.length) { toast({ title: 'Informe ao menos 1 item', tone: 'warning' }); return false; }
        const fil = getFilial();
        const { serie, numero } = reserveNextNumber('nfe');
        const total = +chosen.reduce((s, x) => s + x.q * x.it.vUnCom, 0).toFixed(2);
        const doc = {
          id: `nfe-${App.filialId.toLowerCase()}-${App.ambiente}-${numero}`,
          type: 'nfe', filialId: App.filialId, ambiente: App.ambiente, oportunidadeId: op.id,
          serie, numero, chave: makeChave(fil, 55, serie, numero), protocolo: null,
          emissao: new Date(), status: 'rascunho', versao: 1,
          natOp: 'Venda de produção do estabelecimento', tpNF: '1', idDest: '1', indFinal: '0', indPres: '2',
          emitente: clone(fil), destinatario: clone(pessoaById(op.clienteId)), modFrete: '0',
          desconto: 0, frete: 0, seguro: 0, outras: 0,
          itens: chosen.map((x, idx) => ({ nItem: idx + 1, cProd: x.it.cProd, cEAN: 'SEM GTIN', xProd: x.it.xProd, ncm: x.it.ncm, cfop: '5102', uCom: x.it.uCom, qCom: x.q, vUnCom: x.it.vUnCom, vProd: +(x.q * x.it.vUnCom).toFixed(2), desconto: 0, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: x.q * 10 })),
          pagamentos: [{ tPag: '15', vPag: total, label: 'Boleto bancário' }],
          valor: total, valorDeclarado: total, pesoKg: chosen.reduce((s, x) => s + x.q * 10, 0),
          infCpl: `Gerado a partir de ${op.id} (faturamento parcial).`,
          timeline: [{ t: new Date(), title: `Rascunho gerado do CRM ${op.id}`, desc: `${chosen.length} item(ns) · saldo atualizado.`, tone: 'info' }],
          events: []
        };
        chosen.forEach(x => x.it.qtdFaturada += x.q);
        DB.nfe.unshift(doc);
        toast({ title: 'Rascunho NF-e criado!', msg: `Nº ${numero} · abrindo editor para conferência.` });
        location.hash = `#/editor/nfe/${doc.id}`;
      } }
    ],
    onMount(m) { $$('[data-fq]', m).forEach(inp => inp.addEventListener('input', () => qty[+inp.dataset.fq] = Number(inp.value || 0))); }
  });
}

/* ---------------- Lista dedicada por modelo ---------------- */
Views.docs = function (root, type) {
  const D = DOCS[type];
  if (!D) { location.hash = '#/central'; return; }
  const list = scopedDocs(type);
  root.innerHTML = `
    ${renderContextBanner()}
    <div class="page-head">
      <div>
        <div class="eyebrow">${esc(D.modelo)} · ${esc(D.orgao)}</div>
        <h1>${D.sigla} <span>${esc(D.nome)}</span></h1>
        <p class="sub">${esc(D.resumo)}</p>
      </div>
      <div class="head-actions">
        <a href="#/editor/${type}" class="btn primary">${icon('plus', 15)}Novo ${D.sigla}</a>
      </div>
    </div>
    <div class="card" style="overflow:hidden">
      <div class="table-scroll">
        <table class="tbl">
          <thead><tr><th>Número</th><th>Parte</th><th>Emissão</th><th class="num">Valor</th><th>Pendência</th><th>Situação</th><th style="text-align:right">Ações</th></tr></thead>
          <tbody>
            ${list.map(d => {
              const val = Validators.validateDoc(d);
              const pend = val.rejections[0] ? `${val.rejections[0].rule} (${val.rejections[0].code})` : val.blockers[0] ? `${val.blockers[0].rule} (${val.blockers[0].code})` : '—';
              return `<tr data-od="${d.id}">
                <td data-label="Número"><div class="cell-2"><strong>${esc(docTitle(d))}</strong><small>Série ${d.serie} · v${d.versao || 1}</small></div></td>
                <td data-label="Parte"><div class="cell-party">${avatar(docPartyName(d))}<div><strong>${esc(docPartyName(d))}</strong><small>${esc(d.filialId)} · ${d.ambiente}</small></div></div></td>
                <td data-label="Emissão">${fmtDate(d.emissao)}</td>
                <td class="num" data-label="Valor"><strong>${fmtBRL(d.valor)}</strong></td>
                <td data-label="Pendência"><small style="font-weight:700">${esc(pend)}</small></td>
                <td data-label="Situação">${STATUS_BADGE(d.status, d.type)}</td>
                <td style="text-align:right" data-label="Ações"><button type="button" class="icon-btn sm" data-kebab="${d.id}">${icon('more', 16)}</button></td>
              </tr>`;
            }).join('') || `<tr><td colspan="7" style="text-align:center;padding:30px" class="muted">Nenhum ${D.sigla} neste contexto (${esc(getFilial().sigla)} · ${App.ambiente}).</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;

  $$('[data-kebab]', root).forEach(btn => btn.onclick = e => {
    e.stopPropagation();
    const d = findDoc(btn.dataset.kebab);
    UI.menu(btn, [
      { label: 'Visualizar detalhes', icon: 'eye', onClick: () => openDocModal(d) },
      { label: `Imprimir ${D.aux} (Térmica)`, icon: 'printer', onClick: () => openPrintModal(d, 'thermal') },
      { label: `Imprimir ${D.aux} (Folha A4)`, icon: 'fileText', onClick: () => openPrintModal(d, 'a4') },
      ...(App.perfil !== 'auditor' ? [{ label: 'Editar rascunho', icon: 'edit', onClick: () => location.hash = `#/editor/${d.type}/${d.id}` }] : [])
    ]);
  });
  $$('tr[data-od]', root).forEach(tr => tr.onclick = () => openDocModal(findDoc(tr.dataset.od)));
};
