/* ==========================================================
   GerenteMax · Editores Fiscais (6 seções, revisão por seção,
   autosave versionado e transmissão idempotente)
   ========================================================== */
const ED_SECTIONS = {
  cte: ['01 · Operação', '02 · Percurso', '03 · Pessoas', '04 · Documentos', '05 · Carga', '06 · Valores'],
  mdfe: ['01 · Identificação', '02 · Percurso', '03 · Veículos', '04 · Documentos', '05 · Contratos', '06 · Mercadoria'],
  ciot: ['01 · Enquadramento', '02 · Contrato', '03 · Frota e viagem', '04 · Carga e preço', '05 · Pagamento', '06 · Revisão'],
  nfse: ['01 · Emissão', '02 · Pessoas', '03 · Regime', '04 · Serviço', '05 · Valores', '06 · Revisão'],
  nfe: ['01 · Operação', '02 · Pessoas', '03 · Produtos', '04 · Tributos', '05 · Transporte', '06 · Financeiro']
};

const provBadge = k => k === 'calc'
  ? '<span class="prov prov-calc">Calculado</span>'
  : k === 'imp'
    ? '<span class="prov prov-imp">Importado</span>'
    : '<span class="prov prov-edit">Editável</span>';

function makeBlankDoc(type) {
  const fil = getFilial();
  const { serie, numero } = reserveNextNumber(type);
  const base = {
    id: `${type}-${App.filialId.toLowerCase()}-${App.ambiente}-${numero}`,
    type, filialId: App.filialId, ambiente: App.ambiente,
    serie, numero, emissao: new Date(), status: 'rascunho', versao: 1,
    emitente: clone(fil), protocolo: null,
    timeline: [{ t: new Date(), title: 'Rascunho criado (v1)', desc: `${fil.sigla} · ${App.ambiente}`, tone: 'neutral' }],
    events: []
  };
  if (type === 'cte') return {
    ...base, chave: makeChave(fil, 57, serie, numero),
    cfop: '5353', natOp: 'Prestação de serviço de transporte estadual', tpCTe: '0', tpServ: '0', modal: '01', retira: '1', xDetRetira: '',
    munEnvio: fil.ibge, munIni: fil.ibge, munFim: '2903201',
    remetente: clone(pessoaById('p1')), destinatario: clone(pessoaById('p2')),
    tomaTipo: 'toma3', tomaCod: '3', toma4: null, indIEToma: '1',
    infNFe: [{ chave: makeChave(fil, 55, 2, 1477), origem: 'Importado XML', nNF: 1477, vNF: 9600 }],
    proPred: 'Insumos agrícolas', vCarga: 9600, vAverb: 9600, infQ: [{ cUnid: '01', tpMed: 'PESO BRUTO', qCarga: 400 }],
    rntrc: fil.rntrc, componentes: [{ xNome: 'Frete peso', vComp: 2400 }], vTPrest: 2400, vRec: 2400, valor: 2400, cst: '00', aliqIcms: 12
  };
  if (type === 'mdfe') return {
    ...base, chave: makeChave(fil, 58, serie, numero),
    modal: '1', tpEmit: '1', tpTransp: '2', ufIni: fil.uf, ufFim: fil.uf,
    munCarrega: [fil.ibge], ufPer: [], veiculoId: 'v3', condutores: [clone(motoristaById('m1'))],
    descargas: [{ ibge: '2903201', docs: [{ tipo: 'CTe', chave: makeChave(fil, 57, 2, 411), ref: 'CT-e 411' }] }],
    rntrc: fil.rntrc, infCIOT: null,
    infPag: { resp: fil.cnpj, vContrato: 2400, indPag: '0', componentes: [{ tpComp: '04', vComp: 2400, xComp: 'Frete' }], banco: '001', agencia: '1234', pix: '', parcelas: [] },
    prodPred: { tpCarga: '01', xProd: 'Insumos agrícolas', ncm: '12011000', gtin: 'SEM GTIN' },
    seguro: { respSeg: '1', seguradora: 'Porto Seguro Transportes', cnpj: '61.198.164/0001-60', apolice: '1180045527', averbacao: '0001284466190' },
    valor: 48000, pesoKg: 1250, qtdCte: 1, qtdNfe: 0
  };
  if (type === 'ciot') return {
    ...base, contratoNum: numero, codigo: null, verif: null, dispensaArt29: false, motivoDispensa: '',
    tipoOperacao: '1', contratante: clone(fil), demaisContratantes: [], contratado: clone(pessoaById('p7')),
    motorista: clone(motoristaById('m1')), veiculoId: 'v3',
    dataInicio: toISO(TODAY), dataFim: toISO(new Date(+TODAY + DAY)),
    origem: fil.ibge, destino: '2903201', distanciaKm: 92,
    ncmCarga: '1201', tipoCarga: 'Granel sólido', naturezaCarga: 'Insumos agrícolas',
    pesoKg: 1250, altoDesempenho: false, retornoVazio: false, composicaoVeicular: true,
    valor: 2400, pedagio: 120, adiantamento: 800,
    meioPagamento: 'PIX', titularCredito: 'Marcos Vinícius Oliveira', indPag: '0',
    pixChave: '384.912.605-40', pixId: '', banco: '', agencia: '', conta: '', parcelas: []
  };
  if (type === 'nfse') return {
    ...base, chave: makeChaveNFSe(fil, numero), nDPS: String(numero), dCompet: toISO(TODAY),
    tpEmit: '1', finNFSe: '0', opSimpNac: '1', regEspTrib: '0',
    cLocEmi: fil.ibge, cLocPrestacao: fil.ibge,
    prestador: clone(fil), tomador: clone(pessoaById('p9')),
    indDest: '0', destinatario: null,
    cTribNac: '160201', cTribMun: '101', cNBS: '105011100',
    xDescServ: 'Transporte municipal de carga entre unidades na mesma cidade.',
    vServ: 3200, valor: 3200, descIncond: 0, descCond: 0, tribISSQN: '1', tpRetISSQN: '1', aliq: 3,
    irrf: 48, pis: 20.8, cofins: 96, csll: 32, inss: 0
  };
  return {
    ...base, chave: makeChave(fil, 55, serie, numero),
    natOp: 'Venda de mercadoria', tpNF: '1', idDest: '1', indFinal: '1', indPres: '1',
    destinatario: clone(pessoaById('p3')), modFrete: '0',
    desconto: 1.00, frete: 0, seguro: 0, outras: 0,
    itens: [
      { nItem: 1, cProd: 'EMB-01', cEAN: 'SEM GTIN', xProd: 'Big bag 1000 kg — Lote A', ncm: '63053200', cfop: '5102', uCom: 'UN', qCom: 2.5, vUnCom: 19.90, vProd: 49.75, desconto: 0.33, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: 10 },
      { nItem: 2, cProd: 'EMB-02', cEAN: 'SEM GTIN', xProd: 'Big bag 1000 kg — Lote B', ncm: '63053200', cfop: '5102', uCom: 'UN', qCom: 2.5, vUnCom: 19.90, vProd: 49.75, desconto: 0.33, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: 10 },
      { nItem: 3, cProd: 'EMB-03', cEAN: 'SEM GTIN', xProd: 'Big bag 1000 kg — Lote C', ncm: '63053200', cfop: '5102', uCom: 'UN', qCom: 2.5, vUnCom: 19.90, vProd: 49.75, desconto: 0.34, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: 10 }
    ],
    pagamentos: [{ tPag: '17', vPag: 148.25, label: 'PIX' }],
    valor: 148.25, valorDeclarado: 148.25, pesoKg: 30, infCpl: ''
  };
}

Views.editor = function (root, type, docId) {
  if (!DOCS[type]) { location.hash = '#/central'; return; }
  if (App.perfil === 'auditor') {
    toast({ title: 'Perfil Auditor (somente leitura)', msg: 'Troque o perfil no topo para editar.', tone: 'warning' });
    location.hash = '#/docs/' + type;
    return;
  }

  let doc = docId ? findDoc(docId) : null;
  if (!doc) {
    doc = makeBlankDoc(type);
    DB[type].unshift(doc);
  }
  const D = DOCS[type];
  const sections = ED_SECTIONS[type];
  let secIdx = 0;
  let lastNotice = '';
  let transmitting = false;
  let logicalAttemptId = null;

  const bumpSave = (note = '') => {
    doc.versao = (doc.versao || 1) + 1;
    if (note) lastNotice = note;
    if (doc.type === 'nfe') {
      const vProd = +(doc.itens || []).reduce((s, it) => s + Number(it.qCom || 0) * Number(it.vUnCom || 0), 0).toFixed(2);
      doc.valor = +(vProd + Number(doc.frete || 0) + Number(doc.seguro || 0) + Number(doc.outras || 0) - Number(doc.desconto || 0)).toFixed(2);
    } else if (doc.type === 'cte') {
      doc.valor = Number(doc.vTPrest || 0);
    } else if (doc.type === 'nfse') {
      doc.valor = Number(doc.vServ || 0);
    } else if (doc.type === 'mdfe') {
      const docsAll = (doc.descargas || []).flatMap(g => g.docs || []);
      doc.qtdCte = docsAll.filter(x => x.tipo === 'CTe').length;
      doc.qtdNfe = docsAll.filter(x => x.tipo === 'NFe').length;
    }
    const v = Validators.validateDoc(doc);
    if (['rascunho', 'pendencias', 'pronto'].includes(doc.status)) {
      doc.status = v.blockers.length ? 'pendencias' : 'pronto';
    }
  };

  const renderSection = (val) => {
    // ── CT-e ──────────────────────────────────────────────────
    if (type === 'cte') {
      if (secIdx === 0) return `<div class="fgrid">
        <div class="field col-4"><label>Série / Número ${provBadge('calc')}</label><div class="input is-readonly"><input value="Série ${doc.serie} · Nº ${doc.numero}" readonly></div></div>
        <div class="field col-4"><label>Finalidade (tpCTe) ${provBadge('edit')}</label><div id="s-tpCTe"></div></div>
        <div class="field col-4"><label>Tipo de serviço (tpServ) ${provBadge('edit')}</label><div id="s-tpServ"></div></div>
        <div class="field col-4"><label>CFOP ${provBadge('edit')}</label><div class="input"><input id="i-cfop" value="${esc(doc.cfop)}"></div></div>
        <div class="field col-8"><label>Natureza da operação (natOp) ${provBadge('edit')}</label><div class="input"><input id="i-natOp" value="${esc(doc.natOp)}"></div></div>
      </div>`;
      if (secIdx === 1) return `<div class="fgrid">
        <div class="field col-6"><label>Município de início (IBGE) ${provBadge('edit')}</label><div id="s-munIni"></div></div>
        <div class="field col-6"><label>Município de término (IBGE) ${provBadge('edit')}</label><div id="s-munFim"></div></div>
        <div class="field col-4"><label>Retira? ${provBadge('edit')}</label><div id="s-retira"></div></div>
        <div class="field col-8"><label>Detalhes de retirada (xDetRetira) ${provBadge('edit')}</label><div class="input"><input id="i-detRet" value="${esc(doc.xDetRetira || '')}" placeholder="Opcional"></div></div>
      </div>`;
      if (secIdx === 2) return `<div class="fgrid">
        <div class="field col-6"><label>Tomador (toma3 vs toma4 exclusivo) ${provBadge('edit')}</label><div id="s-toma"></div></div>
        <div class="field col-6"><label>Indicador IE Tomador (indIEToma) ${provBadge('edit')}</label><div id="s-indIE"></div></div>
        <div class="field col-12"><label>IE do Tomador (não preenche ISENTO automaticamente · G022) ${provBadge('edit')}</label><div class="input"><input id="f-toma-ie" value="${esc((doc.tomaTipo === 'toma4' ? doc.toma4?.ie : (doc.tomaCod === '0' ? doc.remetente?.ie : doc.destinatario?.ie)) || '')}" placeholder="Informe a IE do contribuinte…"></div></div>
        <div class="col-12 callout info">${icon('info', 16)}<div><strong>Participantes preservados</strong><p>Remetente: <strong>${esc(doc.remetente?.nome)}</strong> (${esc(munByIbge(doc.remetente?.ibge).nome)}) · Destinatário: <strong>${esc(doc.destinatario?.nome)}</strong> (${esc(munByIbge(doc.destinatario?.ibge).nome)})</p></div></div>
      </div>`;
      if (secIdx === 3) {
        const dupLines = new Set(val.blockers.flatMap(b => b.dupLines || []));
        return `
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm soft" id="btnImpXml">${icon('upload', 14)}Importar XML NF-e (simulação)</button>
            <button type="button" class="btn sm ghost" id="btnAddDup">${icon('plus', 14)}Testar chave duplicada (G039)</button>
          </div>
          ${(doc.infNFe || []).map((n, i) => `<div class="ed-item ${dupLines.has(i) ? 'is-dup' : ''}">
            <div class="ed-item-top"><strong>Linha ${i + 1} · ${esc(n.origem || 'Digitado')}</strong><button type="button" class="btn sm danger-soft" data-rm-nfe="${i}">${icon('trash', 13)}Remover</button></div>
            <div class="input sm"><input class="mono" data-nfe-ch="${i}" value="${esc(n.chave)}"></div>
          </div>`).join('') || '<p class="muted">Nenhuma NF-e vinculada.</p>'}`;
      }
      if (secIdx === 4) return `<div class="fgrid">
        <div class="field col-6"><label>Produto predominante (proPred) ${provBadge('edit')}</label><div class="input"><input id="f-proPred" value="${esc(doc.proPred)}"></div></div>
        <div class="field col-3"><label>Valor da carga (vCarga) ${provBadge('imp')}</label><div class="input"><input type="number" step="0.01" id="i-vCarga" value="${doc.vCarga}"></div></div>
        <div class="field col-3"><label>RNTRC (rodo) ${provBadge('calc')}</label><div class="input"><input id="f-rntrc" value="${esc(doc.rntrc)}"></div></div>
      </div>`;
      return `<div class="fgrid">
        <div class="field col-6"><label>Total da prestação (vTPrest) ${provBadge('edit')}</label><div class="input"><input type="number" step="0.01" id="i-vTPrest" value="${doc.vTPrest}"></div></div>
        <div class="field col-6"><label>Valor a receber (vRec — G048 / 531) ${provBadge('edit')}</label><div class="input ${Number(doc.vRec) > Number(doc.vTPrest) ? 'is-invalid' : ''}"><input type="number" step="0.01" id="f-vRec" value="${doc.vRec}"></div></div>
      </div>`;
    }

    // ── MDF-e ─────────────────────────────────────────────────
    if (type === 'mdfe') {
      if (secIdx === 0) return `<div class="fgrid">
        <div class="field col-4"><label>Tipo de emitente (tpEmit) ${provBadge('edit')}</label><div id="s-tpEmit"></div></div>
        <div class="field col-4"><label>Tipo transportador (tpTransp) ${provBadge('edit')}</label><div id="s-tpTransp"></div></div>
        <div class="field col-4"><label>Modal ${provBadge('calc')}</label><div class="input is-readonly"><input value="1 · Rodoviário" readonly></div></div>
      </div>`;
      if (secIdx === 1) return `<div class="fgrid">
        <div class="field col-6"><label>UF Inicial ${provBadge('edit')}</label><div id="s-ufIni"></div></div>
        <div class="field col-6"><label>UF Final ${provBadge('edit')}</label><div id="s-ufFim"></div></div>
      </div>`;
      if (secIdx === 2) return `<div class="fgrid">
        <div class="field col-6"><label>Veículo de tração ${provBadge('edit')}</label><div id="s-vei"></div></div>
        <div class="field col-6"><label>Condutor ${provBadge('edit')}</label><div id="s-cond"></div></div>
      </div>`;
      if (secIdx === 3) return `
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn sm ghost" id="btnAddDfe">${icon('plus', 14)}Adicionar DF-e na descarga</button>
        </div>
        ${(doc.descargas || []).map((g, gi) => `<div class="ed-item">
          <div class="ed-item-top"><strong>Descarga: ${esc(munByIbge(g.ibge).nome)}/${munByIbge(g.ibge).uf} (${g.docs.length} DF-e)</strong></div>
          ${g.docs.map((x, di) => `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px"><span class="mono">${x.tipo} · ${x.chave.slice(0, 18)}…</span><button type="button" class="btn sm danger-soft" data-rm-dfe="${gi}:${di}">${icon('trash', 12)}Remover</button></div>`).join('')}
        </div>`).join('')}`;
      if (secIdx === 4) return `<div class="fgrid">
        <div class="field col-6"><label>CIOT vinculado (infCIOT · F113 / 684) ${provBadge('edit')}</label><div class="input"><input id="f-ciot" value="${esc(doc.infCIOT?.codigo || '')}" placeholder="Ex.: 849201736451"></div></div>
        <div class="field col-6"><label>Valor contrato infPag (F55b / 302) ${provBadge('edit')}</label><div class="input"><input type="number" step="0.01" id="f-infPag" value="${doc.infPag?.vContrato ?? ''}" placeholder="Obrigatório com 1 DF-e"></div></div>
      </div>`;
      return `<div class="fgrid">
        <div class="field col-6"><label>Produto predominante ${provBadge('edit')}</label><div class="input"><input id="i-xProdM" value="${esc(doc.prodPred?.xProd || '')}"></div></div>
        <div class="field col-6"><label>NCM 8 díg. (F55a / 301 com 1 DF-e) ${provBadge('edit')}</label><div class="input"><input id="f-ncm" value="${esc(doc.prodPred?.ncm || '')}" placeholder="Ex.: 12011000"></div></div>
      </div>`;
    }

    // ── CIOT ──────────────────────────────────────────────────
    if (type === 'ciot') {
      const v = veiculoById(doc.veiculoId);
      const piso = Validators.calcPisoMinimoANTT({ distanciaKm: doc.distanciaKm, eixos: v.eixos, tipoCarga: doc.tipoCarga, altoDesempenho: doc.altoDesempenho, retornoVazio: doc.retornoVazio });
      if (secIdx === 0) return `<div class="fgrid">
        <div class="field col-12"><label>Dispensa do art. 29 (SUROC 6)? ${provBadge('edit')}</label><div style="display:flex;align-items:center;gap:10px">${UI.toggle(doc.dispensaArt29, 'id="t-disp"')}<span>${doc.dispensaArt29 ? 'Operação dispensada (documentar motivo abaixo)' : 'Transporte remunerado sujeito a CIOT'}</span></div></div>
        ${doc.dispensaArt29 ? `<div class="field col-12"><label>Motivo legal da dispensa</label><div class="input"><input id="f-dispensa" value="${esc(doc.motivoDispensa)}" placeholder="Ex.: Autotransporte de veículo novo não emplacado"></div></div>` : ''}
      </div>`;
      if (secIdx === 1) return `<div class="fgrid">
        <div class="field col-6"><label>Tipo de operação (Portaria SUROC 6) ${provBadge('edit')}</label><div id="s-tipoOp"></div></div>
        <div class="field col-6"><label>Contratado (TAC) ${provBadge('edit')}</label><div id="s-tac"></div></div>
        ${String(doc.tipoOperacao) === '2' ? `<div class="col-12 ed-item"><div class="ed-item-top"><strong>Demais contratantes (ContratantesCargaFrac — art. 7º)</strong><button type="button" class="btn sm soft" id="btnAddContratante">${icon('plus', 13)}Adicionar</button></div>${(doc.demaisContratantes || []).map((c, i) => `<div style="display:flex;justify-content:space-between;font-size:12px"><span>${esc(c.nome)} · ${esc(c.doc)}</span><button type="button" class="btn sm danger-soft" data-rm-ct="${i}">Remover</button></div>`).join('') || '<span class="err-txt">Nenhum contratante adicional informado.</span>'}</div>` : ''}
      </div>`;
      if (secIdx === 2) return `<div class="fgrid">
        <div class="field col-4"><label>Veículo automotor ${provBadge('edit')}</label><div id="s-veiC"></div></div>
        <div class="field col-4"><label>Início da viagem</label>${UI.date({ id: 'd-ini', value: doc.dataInicio, onChange: val => { doc.dataInicio = val; bumpSave(); draw(); } })}</div>
        <div class="field col-4"><label>Término previsto</label>${UI.date({ id: 'd-fim', value: doc.dataFim, onChange: val => { doc.dataFim = val; bumpSave(); draw(); } })}</div>
        <div class="field col-4"><label>Distância (km)</label><div class="input"><input type="number" id="f-dist" value="${doc.distanciaKm}"></div></div>
      </div>`;
      if (secIdx === 3) return `<div class="fgrid">
        <div class="field col-4"><label>NCM 4 dígitos ${provBadge('edit')}</label><div class="input"><input id="f-ncm4" value="${esc(doc.ncmCarga)}"></div></div>
        <div class="field col-4"><label>Frete contratado (R$) ${provBadge('edit')}</label><div class="input"><input type="number" step="0.01" id="f-valor-ciot" value="${doc.valor}"></div></div>
        <div class="field col-4"><label>Piso mínimo ANTT (est.) ${provBadge('calc')}</label><div class="input is-readonly"><input value="${fmtBRL(piso.total)}" readonly></div></div>
      </div>`;
      if (secIdx === 4) return `<div class="fgrid">
        <div class="field col-6"><label>Meio de pagamento ${provBadge('edit')}</label><div id="s-meioP"></div></div>
        <div class="field col-6"><label>Condição (indPag) ${provBadge('edit')}</label><div id="s-indPagC"></div></div>
        ${doc.meioPagamento === 'PIX' ? `
          <div class="field col-6"><label>Chave Pix</label><div class="input"><input id="i-pixCh" value="${esc(doc.pixChave || '')}"></div></div>
          <div class="field col-6"><label>Identificador Pix (DCS)</label><div class="input"><input id="f-pixId" value="${esc(doc.pixId || '')}" placeholder="Obrigatório no Pix"></div></div>` : ''}
        ${doc.meioPagamento === 'TED' ? `
          <div class="field col-4"><label>Banco</label><div class="input"><input id="f-banco" value="${esc(doc.banco || '')}"></div></div>
          <div class="field col-4"><label>Agência</label><div class="input"><input id="i-ag" value="${esc(doc.agencia || '')}"></div></div>
          <div class="field col-4"><label>Conta</label><div class="input"><input id="i-ct" value="${esc(doc.conta || '')}"></div></div>` : ''}
        ${String(doc.indPag) === '1' ? `<div class="col-12 ed-item"><div class="ed-item-top"><strong>Parcelas (obrigatórias a prazo)</strong><button type="button" class="btn sm soft" id="btnAddParc">${icon('plus', 13)}Adicionar parcela</button></div>${(doc.parcelas || []).map((p, i) => `<div style="display:flex;justify-content:space-between;font-size:12px"><span>Parcela ${p.num} · Venc. ${fmtDate(p.venc)} · ${fmtBRL(p.valor)}</span><button type="button" class="btn sm danger-soft" data-rm-pc="${i}">Remover</button></div>`).join('') || '<span class="err-txt">Informe ao menos 1 parcela.</span>'}</div>` : `<div class="col-12 callout info">${icon('info', 16)}<div><strong>Pagamento à vista</strong><p>As parcelas são automaticamente omitidas do JSON enviado à ANTT (Caso 08).</p></div></div>`}
      </div>`;
      return `<div class="callout info">${icon('info', 17)}<div><strong>Revisão antes do envio (ANTT)</strong><p>Lotação/Fracionada: encerrar em até 5 dias após o término. TAC-Agregado: período 10–30 dias e prazo de 30 dias após o fim.</p></div></div>`;
    }

    // ── NFS-e / DPS 1.02 ──────────────────────────────────────
    if (type === 'nfse') {
      if (secIdx === 0) return `<div class="fgrid">
        <div class="field col-6"><label>Município de prestação (perfil municipal) ${provBadge('edit')}</label><div id="s-locP"></div></div>
        <div class="field col-3"><label>nDPS (máx. 15, sem 0 inicial)</label><div class="input"><input id="f-nDPS" value="${esc(doc.nDPS)}"></div></div>
        <div class="field col-3"><label>Competência</label>${UI.date({ value: doc.dCompet, onChange: val => { doc.dCompet = val; bumpSave(); draw(); } })}</div>
      </div>`;
      if (secIdx === 1) return `<div class="fgrid">
        <div class="field col-6"><label>Informar destinatário diferente? (indDest · E0908 / E0910)</label><div id="s-indDest"></div></div>
        ${String(doc.indDest) === '1' ? `<div class="field col-6"><label>Nome do destinatário (dest)</label><div class="input"><input id="f-dest-dps" value="${esc(doc.destinatario?.nome || '')}" placeholder="Razão social"></div></div>` : ''}
      </div>`;
      if (secIdx === 2) return `<div class="fgrid">
        <div class="field col-6"><label>Enquadramento Simples (opSimpNac · MEI bloqueia cTribMun)</label><div id="s-simp"></div></div>
        <div class="field col-6"><label>Regime especial (regEspTrib)</label><div class="input is-readonly"><input value="${esc(doc.regEspTrib)} · Padrão" readonly></div></div>
      </div>`;
      if (secIdx === 3) return `<div class="fgrid">
        <div class="field col-4"><label>cTribNac (6 díg.)</label><div class="input"><input id="f-cTribNac" value="${esc(doc.cTribNac)}"></div></div>
        <div class="field col-4"><label>cTribMun (3 díg. · E0313/E0315)</label><div class="input"><input id="f-cTribMun" value="${esc(doc.cTribMun || '')}" placeholder="Vazio para MEI"></div></div>
        <div class="field col-4"><label>cNBS (9 díg.)</label><div class="input"><input id="i-cNBS" value="${esc(doc.cNBS || '')}"></div></div>
        <div class="field col-12"><label>Descrição do serviço (xDescServ)</label><div class="textarea"><textarea id="i-xDesc">${esc(doc.xDescServ || '')}</textarea></div></div>
      </div>`;
      if (secIdx === 4) return `<div class="fgrid">
        <div class="field col-6"><label>Valor do serviço (vServ)</label><div class="input"><input type="number" step="0.01" id="f-vServ" value="${doc.vServ}"></div></div>
        <div class="field col-6"><label>Alíquota ISS (%) ${provBadge('calc')}</label><div class="input is-readonly"><input value="${doc.aliq}%" readonly></div></div>
      </div>`;
      return `<div class="callout info">${icon('info', 17)}<div><strong>Regra de segurança funcional (p. 10)</strong><p>Se o perfil municipal não estiver configurado, o sistema permite salvar rascunho mas bloqueia o envio sem deduzir alíquota pelo CEP.</p></div></div>`;
    }

    // ── NF-e 55 ───────────────────────────────────────────────
    if (secIdx === 0) return `<div class="fgrid">
      <div class="field col-8"><label>Natureza da operação (natOp)</label><div class="input"><input id="i-natOpN" value="${esc(doc.natOp)}"></div></div>
      <div class="field col-4"><label>Destino (idDest)</label><div id="s-idDest"></div></div>
    </div>`;
    if (secIdx === 1) return `<div class="fgrid">
      <div class="field col-6"><label>Destinatário</label><div id="s-destN"></div></div>
      <div class="field col-6"><label>CPF / CNPJ (aceita alfanumérico 2026)</label><div class="input"><input id="f-dest-doc" class="mono" value="${esc(doc.destinatario?.doc || '')}"></div></div>
    </div>`;
    if (secIdx === 2) return `
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <button type="button" class="btn sm soft" id="btnAddItem">${icon('plus', 14)}Adicionar item</button>
        <button type="button" class="btn sm ghost" id="btnTest991">${icon('alert', 14)}Simular 991 itens (Caso 11)</button>
        <span class="muted" style="font-size:12px">${doc.itens.length} / 990 itens</span>
      </div>
      ${doc.itens.slice(0, 8).map((it, i) => `<div class="ed-item">
        <div class="ed-item-top"><strong>Item ${i + 1} · ${esc(it.xProd)}</strong><button type="button" class="btn sm danger-soft" data-rm-item="${i}">Remover</button></div>
        <div class="fgrid">
          <div class="field col-3"><label>qCom (até 4 dec.)</label><div class="input sm"><input type="number" step="0.0001" data-iq="${i}" value="${it.qCom}"></div></div>
          <div class="field col-3"><label>vUnCom</label><div class="input sm"><input type="number" step="0.01" data-iv="${i}" value="${it.vUnCom}"></div></div>
          <div class="field col-3"><label>vProd ${provBadge('calc')}</label><div class="input sm is-readonly"><input value="${fmtMoney(Number(it.qCom) * Number(it.vUnCom))}" readonly></div></div>
          <div class="field col-3"><label>Desc. rateado ${provBadge('calc')}</label><div class="input sm is-readonly"><input value="${fmtMoney(it.desconto || 0)}" readonly></div></div>
        </div>
      </div>`).join('')}
      ${doc.itens.length > 8 ? `<div class="callout warning">${icon('info', 16)}<div><strong>Exibindo os 8 primeiros de ${doc.itens.length} itens</strong><p>Todos os itens são considerados na validação de limite (990) e totais.</p></div></div>` : ''}`;
    if (secIdx === 3) return `<div class="callout info">${icon('info', 17)}<div><strong>Tributação por item</strong><p>ICMS CST/CSOSN, IPI, PIS/COFINS e campos da reforma (IBS/CBS/IS) calculados sem fixar alíquotas em componentes de interface.</p></div></div>`;
    if (secIdx === 4) return `<div class="fgrid">
      <div class="field col-4"><label>Desconto total a ratear (R$)</label><div class="input"><input type="number" step="0.01" id="i-descN" value="${doc.desconto || 0}"></div></div>
      <div class="field col-4"><label>Frete (R$)</label><div class="input"><input type="number" step="0.01" id="i-freteN" value="${doc.frete || 0}"></div></div>
      <div class="field col-4"><label>Ajuste em centavos</label><button type="button" class="btn soft block" id="btnRatear">${icon('bolt', 14)}Recalcular rateio exato</button></div>
      <div class="col-12 muted" style="font-size:12px">Distribuição atual nos primeiros itens: ${doc.itens.slice(0, 5).map((it, i) => `#${i + 1}: <strong>${fmtBRL(it.desconto || 0)}</strong>`).join(' · ')}</div>
    </div>`;
    return `<div class="fgrid">
      <div class="field col-6"><label>Total recalculado (vNF) ${provBadge('calc')}</label><div class="input is-readonly"><input value="${fmtBRL(doc.valor)}" readonly></div></div>
      <div class="field col-6"><label>Total declarado (conferência) ${provBadge('edit')}</label><div class="input"><input type="number" step="0.01" id="f-vDecl" value="${doc.valorDeclarado ?? doc.valor}"></div></div>
    </div>`;
  };

  const draw = () => {
    const val = Validators.validateDoc(doc);
    const totalIssues = val.blockers.length + val.rejections.length;

    root.innerHTML = `
      ${renderContextBanner()}
      <div class="page-head">
        <div>
          <div class="eyebrow">${esc(D.modelo)} · Rascunho v${doc.versao || 1}</div>
          <h1>${esc(docTitle(doc))}</h1>
          <p class="sub">${lastNotice || 'Autosave versionado ativo. Diferenciação visual entre campos editáveis, calculados e importados.'}</p>
        </div>
        <div class="head-actions">
          <button type="button" class="btn ghost" id="btnPrintT">${icon('printer', 15)}Térmica (80mm)</button>
          <button type="button" class="btn ghost" id="btnPrintA4">${icon('fileText', 15)}Folha A4</button>
          <button type="button" class="btn ghost" id="btnSave">${icon('save', 15)}Salvar v${(doc.versao || 1) + 1}</button>
          <button type="button" class="btn soft" id="btnSimTimeout">${icon('clock', 15)}Simular timeout</button>
          <button type="button" class="btn primary" id="btnTransmit" ${transmitting ? 'disabled' : ''}>${icon('send', 15)}${transmitting ? 'Transmitindo…' : 'Transmitir'}</button>
        </div>
      </div>

      <div class="ed-layout">
        <div class="card ed-steps">
          ${sections.map((s, i) => {
            const cnt = val.blockers.filter(b => b.section === s).length;
            return `<button type="button" class="ed-step ${secIdx === i ? 'active' : ''}" data-es="${i}"><span>${esc(s)}</span>${cnt ? `<span class="ed-cnt">${cnt}</span>` : ''}</button>`;
          }).join('')}
        </div>

        <div class="card ed-main">
          <div class="ed-head"><h2>${esc(sections[secIdx])}</h2>${STATUS_BADGE(doc.status, doc.type)}</div>
          <div class="ed-body">${renderSection(val)}</div>
          <div class="ed-foot">
            <button type="button" class="btn ghost" id="btnPrev" ${secIdx === 0 ? 'disabled' : ''}>${icon('arrowLeft', 14)}Anterior</button>
            <button type="button" class="btn primary" id="btnNext" ${secIdx === sections.length - 1 ? 'disabled' : ''}>Próximo${icon('arrowRight', 14)}</button>
          </div>
        </div>

        <aside class="ed-side">
          <div class="card card-pad">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <strong style="font-size:14px">Revisão</strong>
              <span class="tag-model ${totalIssues ? '' : 'outline'}">${totalIssues ? totalIssues + ' bloqueio(s)' : 'Pronto'}</span>
            </div>
            ${!val.rejections.length && !val.blockers.length && !val.warnings.length
              ? `<div class="callout success">${icon('checkCircle', 16)}<div><strong>Tudo certo!</strong><p>Sem pendências locais ou rejeições.</p></div></div>`
              : `<div class="rev-group">
                  ${val.rejections.map(r => `<div class="callout danger">${icon('xCircle', 15)}<div><strong>${esc(r.title)}</strong><p>${esc(r.msg)}</p><small>${esc(r.origin)}</small></div></div>`).join('')}
                  ${val.blockers.map((b, bi) => `<div class="callout danger">${icon('alert', 15)}<div><strong>${esc(b.title)}</strong><p>${esc(b.msg)}</p><small>${esc(b.origin)}${b.code ? `, código ${b.code}` : ''}</small>${b.actionType ? `<button type="button" class="btn sm danger" style="margin-top:6px" data-bact="${bi}">${esc(b.actionLabel)}</button>` : ''}</div></div>`).join('')}
                  ${val.warnings.map(w => `<div class="callout warning">${icon('info', 15)}<div><strong>${esc(w.title)}</strong><p>${esc(w.msg)}</p><small>${esc(w.origin)}</small></div></div>`).join('')}
                </div>`}
          </div>
        </aside>
      </div>`;

    bindEditorEvents(val);
  };

  function bindEditorEvents(val) {
    $$('[data-es]', root).forEach(b => b.onclick = () => { secIdx = +b.dataset.es; draw(); });
    if ($('#btnPrev', root)) $('#btnPrev', root).onclick = () => { secIdx = Math.max(0, secIdx - 1); draw(); };
    if ($('#btnNext', root)) $('#btnNext', root).onclick = () => { secIdx = Math.min(sections.length - 1, secIdx + 1); draw(); };
    $('#btnPrintT', root).onclick = () => openPrintModal(doc, 'thermal');
    $('#btnPrintA4', root).onclick = () => openPrintModal(doc, 'a4');
    $('#btnSave', root).onclick = () => { bumpSave(`Rascunho salvo (v${doc.versao + 1}) em ${fmtTime(new Date())}.`); toast({ title: `Rascunho salvo v${doc.versao}`, tone: 'info', duration: 2000 }); draw(); };

    // Ações dos botões dentro dos bloqueios (ex: remover duplicidade, abrir contrato)
    $$('[data-bact]', root).forEach(btn => btn.onclick = () => {
      const b = val.blockers[+btn.dataset.bact];
      if (b.actionType === 'remove-nfe') {
        doc.infNFe.splice(b.index, 1);
        bumpSave('Chave duplicada removida.');
        draw();
      } else if (b.actionType === 'open-contract' && doc.viagemId) {
        location.hash = '#/viagem/' + doc.viagemId;
      }
    });

    // Idempotência (Caso 13: duplo clique não gera nova numeração)
    const doTransmit = (simulateTimeout = false) => {
      if (transmitting) return;
      const v = Validators.validateDoc(doc);
      if (v.blockers.length) {
        const first = v.blockers[0];
        const targetSec = sections.indexOf(first.section);
        if (targetSec >= 0) secIdx = targetSec;
        draw();
        const el = first.fieldId ? $('#' + first.fieldId, root) : null;
        if (el) el.focus();
        toast({ title: 'Envio bloqueado pela revisão local', msg: `${first.rule}: ${first.title}`, tone: 'danger' });
        return;
      }
      transmitting = true;
      logicalAttemptId = logicalAttemptId || `ATT-${Date.now()}`;
      draw();
      setTimeout(() => {
        transmitting = false;
        if (simulateTimeout) {
          doc.status = 'aguardando_consulta';
          doc.timeline.push({ t: new Date(), title: 'Timeout na resposta — Aguardando consulta', desc: `Tentativa lógica ${logicalAttemptId} preservada (sem nova numeração).`, tone: 'warning' });
          toast({ title: 'Sem resposta do autorizador', msg: 'Status: Aguardando consulta. Consulte antes de repetir.', tone: 'warning' });
        } else {
          doc.status = 'autorizada';
          doc.protocolo = doc.protocolo || ('22926' + String(Date.now()).slice(-10));
          doc.rejeicaoAutorizador = null;
          if (doc.type === 'ciot' && !doc.codigo) { doc.codigo = '901827364512'; doc.verif = '3301'; }
          doc.timeline.push({ t: new Date(), title: 'Autorizado (Simulação)', desc: `Tentativa ${logicalAttemptId} · Prot. ${doc.protocolo}`, tone: 'success' });
          toast({ title: `${D.sigla} autorizado!`, msg: `Protocolo ${doc.protocolo}` });
        }
        draw();
      }, 650);
    };
    $('#btnTransmit', root).onclick = () => doTransmit(false);
    $('#btnSimTimeout', root).onclick = () => doTransmit(true);

    // Bindings por modelo
    if (type === 'cte') {
      if ($('#s-tpCTe', root)) $('#s-tpCTe', root).innerHTML = UI.select({ value: doc.tpCTe, options: [{ value: '0', label: '0 · Normal' }, { value: '1', label: '1 · Complemento' }, { value: '3', label: '3 · Substituição' }], onChange: v => { doc.tpCTe = v; bumpSave(); draw(); } });
      if ($('#s-tpServ', root)) $('#s-tpServ', root).innerHTML = UI.select({ value: doc.tpServ, options: [{ value: '0', label: '0 · Normal' }, { value: '1', label: '1 · Subcontratação' }, { value: '2', label: '2 · Redespacho' }], onChange: v => { doc.tpServ = v; bumpSave(); draw(); } });
      if ($('#s-munIni', root)) $('#s-munIni', root).innerHTML = UI.select({ value: doc.munIni, searchable: true, options: MUNICIPIOS.map(m => ({ value: m.ibge, label: `${m.nome}/${m.uf}`, hint: `IBGE ${m.ibge}` })), onChange: v => { doc.munIni = v; bumpSave('UF/Município alterado — cálculos fiscais dependentes sinalizados para reconferência.'); draw(); } });
      if ($('#s-munFim', root)) $('#s-munFim', root).innerHTML = UI.select({ value: doc.munFim, searchable: true, options: MUNICIPIOS.map(m => ({ value: m.ibge, label: `${m.nome}/${m.uf}`, hint: `IBGE ${m.ibge}` })), onChange: v => { doc.munFim = v; bumpSave('Município final alterado — revalide CFOP/ICMS/ISS.'); draw(); } });
      if ($('#s-retira', root)) $('#s-retira', root).innerHTML = UI.select({ value: doc.retira, options: [{ value: '1', label: '1 · Não' }, { value: '0', label: '0 · Sim' }], onChange: v => { doc.retira = v; bumpSave(); draw(); } });
      if ($('#s-toma', root)) $('#s-toma', root).innerHTML = UI.select({ value: doc.tomaTipo === 'toma4' ? '4' : doc.tomaCod, options: [{ value: '0', label: 'toma3 · 0 Remetente' }, { value: '3', label: 'toma3 · 3 Destinatário' }, { value: '4', label: 'toma4 · 4 Outros' }], onChange: v => { if (v === '4') { doc.tomaTipo = 'toma4'; doc.toma4 = doc.toma4 || clone(pessoaById('p3')); } else { doc.tomaTipo = 'toma3'; doc.tomaCod = v; doc.toma4 = null; } bumpSave(); draw(); } });
      if ($('#s-indIE', root)) $('#s-indIE', root).innerHTML = UI.select({ value: doc.indIEToma, options: [{ value: '1', label: '1 · Contribuinte ICMS' }, { value: '2', label: '2 · Isento' }, { value: '9', label: '9 · Não contribuinte' }], onChange: v => { doc.indIEToma = v; bumpSave(); draw(); } });
      if ($('#f-toma-ie', root)) $('#f-toma-ie', root).onchange = e => { const t = doc.tomaTipo === 'toma4' ? doc.toma4 : (doc.tomaCod === '0' ? doc.remetente : doc.destinatario); if (t) t.ie = e.target.value; bumpSave(); draw(); };
      if ($('#btnImpXml', root)) $('#btnImpXml', root).onclick = () => { const ch = makeChave(getFilial(), 55, 2, 1480 + doc.infNFe.length); doc.infNFe.push({ chave: ch, origem: 'Importado XML', nNF: 1480 + doc.infNFe.length, vNF: 9600 }); bumpSave('XML NF-e importado com sucesso.'); draw(); };
      if ($('#btnAddDup', root)) $('#btnAddDup', root).onclick = () => { const first = doc.infNFe[0]?.chave || makeChave(getFilial(), 55, 2, 1477); doc.infNFe.push({ chave: first, origem: 'Digitado', nNF: 1477, vNF: 9600 }); bumpSave('Chave duplicada inserida para teste G039.'); draw(); };
      $$('[data-rm-nfe]', root).forEach(b => b.onclick = () => { doc.infNFe.splice(+b.dataset.rmNfe, 1); bumpSave(); draw(); });
      if ($('#i-vTPrest', root)) $('#i-vTPrest', root).onchange = e => { doc.vTPrest = Number(e.target.value || 0); bumpSave(); draw(); };
      if ($('#f-vRec', root)) $('#f-vRec', root).onchange = e => { doc.vRec = Number(e.target.value || 0); bumpSave(); draw(); };
      if ($('#f-proPred', root)) $('#f-proPred', root).onchange = e => { doc.proPred = e.target.value; bumpSave(); draw(); };
      if ($('#f-rntrc', root)) $('#f-rntrc', root).onchange = e => { doc.rntrc = e.target.value; bumpSave(); draw(); };
    }

    if (type === 'mdfe') {
      if ($('#s-tpEmit', root)) $('#s-tpEmit', root).innerHTML = UI.select({ value: doc.tpEmit, options: [{ value: '1', label: '1 · Prestador serviço' }, { value: '2', label: '2 · Carga própria' }, { value: '3', label: '3 · CT-e globalizado' }], onChange: v => { doc.tpEmit = v; bumpSave(); draw(); } });
      if ($('#s-tpTransp', root)) $('#s-tpTransp', root).innerHTML = UI.select({ value: doc.tpTransp, options: [{ value: '', label: 'Não informar' }, { value: '1', label: '1 · ETC' }, { value: '2', label: '2 · TAC' }, { value: '3', label: '3 · CTC' }], onChange: v => { doc.tpTransp = v; bumpSave(); draw(); } });
      if ($('#s-ufIni', root)) $('#s-ufIni', root).innerHTML = UI.select({ value: doc.ufIni, options: Object.keys(UF_NOMES).map(u => ({ value: u, label: `${u} · ${UF_NOMES[u]}` })), onChange: v => { doc.ufIni = v; bumpSave('UF inicial alterada — verifique rota e duplicidade.'); draw(); } });
      if ($('#s-ufFim', root)) $('#s-ufFim', root).innerHTML = UI.select({ value: doc.ufFim, options: Object.keys(UF_NOMES).map(u => ({ value: u, label: `${u} · ${UF_NOMES[u]}` })), onChange: v => { doc.ufFim = v; bumpSave('UF final alterada — verifique rota.'); draw(); } });
      if ($('#s-vei', root)) $('#s-vei', root).innerHTML = UI.select({ value: doc.veiculoId, options: VEICULOS.map(v => ({ value: v.id, label: `${v.placa} · ${v.tipo}` })), onChange: v => { doc.veiculoId = v; bumpSave(); draw(); } });
      if ($('#s-cond', root)) $('#s-cond', root).innerHTML = UI.select({ value: doc.condutores[0]?.id || 'm1', options: MOTORISTAS.map(m => ({ value: m.id, label: `${m.nome} (${m.cpf})` })), onChange: v => { doc.condutores = [clone(motoristaById(v))]; bumpSave(); draw(); } });
      if ($('#btnAddDfe', root)) $('#btnAddDfe', root).onclick = () => { doc.descargas[0].docs.push({ tipo: 'CTe', chave: makeChave(getFilial(), 57, 2, 500 + doc.descargas[0].docs.length), ref: 'CT-e adicional' }); bumpSave(); draw(); };
      $$('[data-rm-dfe]', root).forEach(b => b.onclick = () => { const [gi, di] = b.dataset.rmDfe.split(':').map(Number); doc.descargas[gi].docs.splice(di, 1); bumpSave(); draw(); });
      if ($('#f-ciot', root)) $('#f-ciot', root).onchange = e => { doc.infCIOT = e.target.value.trim() ? { codigo: e.target.value.trim(), respDoc: getFilial().cnpj } : null; bumpSave(); draw(); };
      if ($('#f-infPag', root)) $('#f-infPag', root).onchange = e => { const valP = Number(e.target.value || 0); doc.infPag = valP > 0 ? { ...(doc.infPag || {}), resp: getFilial().cnpj, vContrato: valP } : null; bumpSave(); draw(); };
      if ($('#f-ncm', root)) $('#f-ncm', root).onchange = e => { doc.prodPred.ncm = e.target.value; bumpSave(); draw(); };
    }

    if (type === 'ciot') {
      if ($('#t-disp', root)) $('#t-disp', root).onclick = () => { doc.dispensaArt29 = !doc.dispensaArt29; bumpSave(); draw(); };
      if ($('#f-dispensa', root)) $('#f-dispensa', root).onchange = e => { doc.motivoDispensa = e.target.value; bumpSave(); draw(); };
      if ($('#s-tipoOp', root)) $('#s-tipoOp', root).innerHTML = UI.select({ value: doc.tipoOperacao, options: [{ value: '1', label: '1 · Lotação' }, { value: '2', label: '2 · Fracionada' }, { value: '3', label: '3 · TAC-Agregado' }], onChange: v => { doc.tipoOperacao = v; bumpSave(); draw(); } });
      if ($('#s-tac', root)) $('#s-tac', root).innerHTML = UI.select({ value: doc.contratado?.id || 'p7', options: PESSOAS.filter(p => p.tipo === 'PF').map(p => ({ value: p.id, label: p.nome })), onChange: v => { doc.contratado = clone(pessoaById(v)); bumpSave(); draw(); } });
      if ($('#btnAddContratante', root)) $('#btnAddContratante', root).onclick = () => { doc.demaisContratantes.push(clone(pessoaById('p4'))); bumpSave(); draw(); };
      $$('[data-rm-ct]', root).forEach(b => b.onclick = () => { doc.demaisContratantes.splice(+b.dataset.rmCt, 1); bumpSave(); draw(); });
      if ($('#s-veiC', root)) $('#s-veiC', root).innerHTML = UI.select({ value: doc.veiculoId, options: VEICULOS.map(v => ({ value: v.id, label: `${v.placa} (${v.eixos} eixos)` })), onChange: v => { doc.veiculoId = v; bumpSave(); draw(); } });
      if ($('#f-dist', root)) $('#f-dist', root).onchange = e => { doc.distanciaKm = Number(e.target.value || 0); bumpSave(); draw(); };
      if ($('#f-ncm4', root)) $('#f-ncm4', root).onchange = e => { doc.ncmCarga = e.target.value; bumpSave(); draw(); };
      if ($('#f-valor-ciot', root)) $('#f-valor-ciot', root).onchange = e => { doc.valor = Number(e.target.value || 0); bumpSave(); draw(); };
      if ($('#s-meioP', root)) $('#s-meioP', root).innerHTML = UI.select({ value: doc.meioPagamento, options: [{ value: 'PIX', label: 'PIX' }, { value: 'TED', label: 'TED / Conta' }], onChange: v => { doc.meioPagamento = v; bumpSave(); draw(); } });
      if ($('#s-indPagC', root)) $('#s-indPagC', root).innerHTML = UI.select({ value: doc.indPag, options: [{ value: '0', label: '0 · À vista' }, { value: '1', label: '1 · A prazo' }], onChange: v => { doc.indPag = v; bumpSave(); draw(); } });
      if ($('#i-pixCh', root)) $('#i-pixCh', root).onchange = e => { doc.pixChave = e.target.value; bumpSave(); draw(); };
      if ($('#f-pixId', root)) $('#f-pixId', root).onchange = e => { doc.pixId = e.target.value; bumpSave(); draw(); };
      if ($('#f-banco', root)) $('#f-banco', root).onchange = e => { doc.banco = e.target.value; bumpSave(); draw(); };
      if ($('#btnAddParc', root)) $('#btnAddParc', root).onclick = () => { doc.parcelas.push({ num: doc.parcelas.length + 1, venc: toISO(new Date(+TODAY + 15 * DAY)), valor: doc.valor }); bumpSave(); draw(); };
      $$('[data-rm-pc]', root).forEach(b => b.onclick = () => { doc.parcelas.splice(+b.dataset.rmPc, 1); bumpSave(); draw(); });
    }

    if (type === 'nfse') {
      if ($('#s-locP', root)) $('#s-locP', root).innerHTML = UI.select({ value: doc.cLocPrestacao, options: Object.entries(PERFIS_MUNICIPAIS).map(([ibge, p]) => ({ value: ibge, label: `${p.municipio} ${p.configurado ? '(v' + p.versao + ')' : '— NÃO CONFIGURADO'}` })), onChange: v => { doc.cLocPrestacao = v; bumpSave('Perfil municipal alterado — envio bloqueado se não configurado.'); draw(); } });
      if ($('#f-nDPS', root)) $('#f-nDPS', root).onchange = e => { doc.nDPS = e.target.value; bumpSave(); draw(); };
      if ($('#s-indDest', root)) $('#s-indDest', root).innerHTML = UI.select({
        value: doc.indDest,
        options: [{ value: '0', label: '0 · Mesmo do tomador (omitir dest)' }, { value: '1', label: '1 · Destinatário diferente (exigir dest)' }],
        onChange: async v => {
          if (v === '0' && doc.indDest === '1' && doc.destinatario) {
            const ok = await Modal.confirm({ title: 'Descartar destinatário?', msg: 'Ao mudar indDest para 0, o grupo dest deve ser omitido do XML (Regra E0908). Confirmar descarte?', confirmLabel: 'Descartar e mudar', danger: true });
            if (!ok) { draw(); return; }
            doc.destinatario = null;
          }
          doc.indDest = v;
          if (v === '1' && !doc.destinatario) doc.destinatario = { nome: '', doc: '' };
          bumpSave(); draw();
        }
      });
      if ($('#f-dest-dps', root)) $('#f-dest-dps', root).onchange = e => { doc.destinatario = e.target.value ? { nome: e.target.value, doc: '14.228.910/0001-44' } : null; bumpSave(); draw(); };
      if ($('#s-simp', root)) $('#s-simp', root).innerHTML = UI.select({ value: doc.opSimpNac, options: [{ value: '1', label: '1 · Não optante' }, { value: '2', label: '2 · MEI (veda cTribMun · E0313)' }, { value: '3', label: '3 · ME/EPP Simples' }], onChange: v => { doc.opSimpNac = v; bumpSave(); draw(); } });
      if ($('#f-cTribNac', root)) $('#f-cTribNac', root).onchange = e => { doc.cTribNac = e.target.value; bumpSave(); draw(); };
      if ($('#f-cTribMun', root)) $('#f-cTribMun', root).onchange = e => { doc.cTribMun = e.target.value; bumpSave(); draw(); };
      if ($('#f-vServ', root)) $('#f-vServ', root).onchange = e => { doc.vServ = Number(e.target.value || 0); bumpSave(); draw(); };
    }

    if (type === 'nfe') {
      if ($('#s-idDest', root)) $('#s-idDest', root).innerHTML = UI.select({ value: doc.idDest, options: [{ value: '1', label: '1 · Interna' }, { value: '2', label: '2 · Interestadual' }], onChange: v => { doc.idDest = v; bumpSave('Destino alterado — revalide CFOP e alíquotas.'); draw(); } });
      if ($('#s-destN', root)) $('#s-destN', root).innerHTML = UI.select({ value: doc.destinatario?.id || 'p3', options: PESSOAS.map(p => ({ value: p.id, label: `${p.nome} (${p.uf})`, hint: p.doc })), onChange: v => { doc.destinatario = clone(pessoaById(v)); bumpSave(); draw(); } });
      if ($('#f-dest-doc', root)) $('#f-dest-doc', root).onchange = e => { doc.destinatario.doc = e.target.value; bumpSave(); draw(); };
      if ($('#btnAddItem', root)) $('#btnAddItem', root).onclick = () => {
        if (doc.itens.length >= 990) { toast({ title: 'Limite de 990 itens atingido!', msg: 'O 991º item é bloqueado — revise o faturamento manualmente.', tone: 'danger' }); return; }
        doc.itens.push({ nItem: doc.itens.length + 1, cProd: `IT-${doc.itens.length + 1}`, cEAN: 'SEM GTIN', xProd: 'Produto adicional', ncm: '63053200', cfop: '5102', uCom: 'UN', qCom: 1, vUnCom: 19.90, vProd: 19.90, desconto: 0, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: 1 });
        bumpSave(); draw();
      };
      if ($('#btnTest991', root)) $('#btnTest991', root).onclick = () => {
        while (doc.itens.length < 991) doc.itens.push({ nItem: doc.itens.length + 1, cProd: `IT-${doc.itens.length + 1}`, cEAN: 'SEM GTIN', xProd: 'Item sintético', ncm: '63053200', cfop: '5102', uCom: 'UN', qCom: 1, vUnCom: 10, vProd: 10, desconto: 0, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: 1 });
        bumpSave('991 itens carregados — verifique bloqueio na Revisão.'); draw();
      };
      $$('[data-rm-item]', root).forEach(b => b.onclick = () => { doc.itens.splice(+b.dataset.rmItem, 1); bumpSave(); draw(); });
      $$('[data-iq]', root).forEach(inp => inp.onchange = () => { const it = doc.itens[+inp.dataset.iq]; it.qCom = Number(inp.value || 0); it.vProd = +(it.qCom * it.vUnCom).toFixed(2); bumpSave(); draw(); });
      $$('[data-iv]', root).forEach(inp => inp.onchange = () => { const it = doc.itens[+inp.dataset.iv]; it.vUnCom = Number(inp.value || 0); it.vProd = +(it.qCom * it.vUnCom).toFixed(2); bumpSave(); draw(); });
      if ($('#i-descN', root)) $('#i-descN', root).onchange = e => { doc.desconto = Number(e.target.value || 0); bumpSave(); draw(); };
      if ($('#i-freteN', root)) $('#i-freteN', root).onchange = e => { doc.frete = Number(e.target.value || 0); bumpSave(); draw(); };
      if ($('#btnRatear', root)) $('#btnRatear', root).onclick = () => {
        const shares = Validators.allocateCents(doc.desconto || 0, doc.itens.map(it => it.qCom * it.vUnCom || 1));
        doc.itens.forEach((it, i) => it.desconto = shares[i]);
        bumpSave(`Rateio exato recalculado: ${shares.slice(0, 4).map(fmtBRL).join(' / ')}`);
        toast({ title: 'Rateio exato em centavos aplicado', msg: shares.slice(0, 4).map(fmtBRL).join(' · ') });
        draw();
      };
      if ($('#f-vDecl', root)) $('#f-vDecl', root).onchange = e => { doc.valorDeclarado = Number(e.target.value || 0); bumpSave(); draw(); };
    }
  }

  draw();
};
