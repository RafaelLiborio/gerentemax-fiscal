/* ==========================================================
   GerenteMax · Impressão Dupla: Térmica (80mm) + Folha A4 Oficial
   Cobre DANFE 55, DACTE 57, DAMDFE 58, DANFSe v1.02 e Extrato CIOT
   ========================================================== */
const RP_MODES = [
  { id: 'via1', label: '1ª Via', tag: '1ª VIA · CLIENTE / TOMADOR' },
  { id: 'via2', label: '2ª Via', tag: '2ª VIA · CONTABILIDADE / ARQ.' },
  { id: 'simp', label: 'Simplif.', tag: 'RESUMIDO · CONFERÊNCIA' },
  { id: 'comp', label: 'Completa', tag: 'COMPLETA · DADOS FISCAIS' }
];

function qrSvg(seed, size = 56) {
  const N = 21;
  let h = 2166136261;
  for (const c of String(seed || 'gerentemax')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  const next = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) % 2; };
  const g = Array.from({ length: N }, () => Array(N).fill(0));
  const res = Array.from({ length: N }, () => Array(N).fill(0));
  const finder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const rr = r0 + r, cc = c0 + c;
      if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
      res[rr][cc] = 1;
      const inB = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      g[rr][cc] = (inB && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4))) ? 1 : 0;
    }
  };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
  let rects = '';
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const on = res[r][c] ? g[r][c] : ((r === 6 || c === 6) ? (r + c) % 2 === 0 : next());
    if (on) rects += `<rect x="${c + 1}" y="${r + 1}" width="1" height="1"/>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${N + 2} ${N + 2}" shape-rendering="crispEdges" aria-hidden="true"><rect width="${N + 2}" height="${N + 2}" fill="#fff"/><g fill="#121212">${rects}</g></svg>`;
}

function rpBarcodeSvg(seed, height = 34) {
  const src = String(seed || '29261200000000000000').replace(/\D/g, '').padEnd(44, '7').slice(0, 44);
  const bars = [];
  let x = 0;
  for (let i = 0; i < src.length; i++) {
    const n = +src[i] || 0;
    const bw = 1 + (n % 3), sw = 1 + ((n >> 1) % 2);
    bars.push(`<rect x="${x}" y="0" width="${bw}" height="${height}"/>`);
    x += bw + sw;
  }
  return `<svg viewBox="0 0 ${Math.max(x, 10)} ${height}" width="100%" height="${height}" preserveAspectRatio="none" aria-hidden="true"><g fill="#23221f">${bars.join('')}</g></svg>`;
}

function a4BarcodeHtml(str) {
  let h = '';
  const src = String(str || '').replace(/\D/g, '').padEnd(44, '0').slice(0, 44);
  for (const ch of src) {
    const n = +ch || 0;
    h += `<i style="flex:${1 + (n % 3)}"></i><b style="flex:${1 + ((n >> 1) % 2)}"></b>`;
  }
  return h;
}

const rpRow = (l, v, cls = '') => `<div class="rp-row ${cls}"><span>${l}</span><b>${v}</b></div>`;
const rpSep = () => `<div class="rp-sep"></div>`;

function renderThermalReceipt(d, mode = 'comp') {
  const D = DOCS[d.type];
  const fil = d.emitente || getFilial();
  const M = RP_MODES.find(x => x.id === mode) || RP_MODES[3];
  const isSimp = mode === 'simp';
  const isSim = d.ambiente === 'simulacao';
  const isCanc = d.status === 'cancelada';

  const banner = isCanc
    ? `<div class="rp-banner is-canc">DOCUMENTO CANCELADO</div>`
    : isSim
      ? `<div class="rp-banner">SIMULAÇÃO · SEM VALOR FISCAL</div>`
      : '';

  let body = '';
  let qrSeed = d.chave || d.codigo || '';

  if (d.type === 'nfe') {
    const itens = d.itens || [];
    const vProd = itens.reduce((s, it) => s + Number(it.qCom) * Number(it.vUnCom), 0);
    body = `
      <div class="rp-block"><div class="rp-k">DESTINATÁRIO</div><div><strong>${esc(d.destinatario?.nome || '—')}</strong></div><div>${esc(d.destinatario?.doc || '')}</div></div>
      <div class="rp-block"><div class="rp-k">NATUREZA DA OPERAÇÃO</div><div>${esc(d.natOp || 'Venda')}</div></div>
      ${rpSep()}
      <div class="rp-k">ITENS (${itens.length})</div>
      ${itens.slice(0, 10).map(it => `<div class="rp-item"><div class="rp-row"><span>${fmtNum(it.qCom, 4)} ${esc(it.uCom)} ${esc(it.xProd)}</span><b>${fmtMoney(Number(it.qCom) * Number(it.vUnCom))}</b></div>${!isSimp ? `<div class="rp-sub">NCM ${onlyDigits(it.ncm)} · CFOP ${it.cfop || '5102'}${it.desconto ? ` · Desc -${fmtMoney(it.desconto)}` : ''}</div>` : ''}</div>`).join('')}
      ${itens.length > 10 ? `<div class="rp-sub">… e mais ${itens.length - 10} item(ns) no XML completo.</div>` : ''}
      ${rpSep()}
      ${rpRow('Subtotal produtos', fmtMoney(vProd))}
      ${Number(d.desconto || 0) ? rpRow('Desconto rateado', '-' + fmtMoney(d.desconto)) : ''}
      ${Number(d.frete || 0) ? rpRow('Frete', fmtMoney(d.frete)) : ''}
      ${rpRow('TOTAL NF-e', fmtBRL(d.valor), 'rp-total')}`;
  } else if (d.type === 'cte') {
    const mI = munByIbge(d.munIni), mF = munByIbge(d.munFim);
    body = `
      <div class="rp-block"><div class="rp-k">PERCURSO (IBGE)</div><div><strong>${esc(mI.nome)}/${mI.uf} → ${esc(mF.nome)}/${mF.uf}</strong></div><div class="rp-sub">${mI.ibge} → ${mF.ibge} · CFOP ${d.cfop}</div></div>
      <div class="rp-block"><div class="rp-k">PARTES</div><div>REM: ${esc(d.remetente?.nome)}</div><div>DST: ${esc(d.destinatario?.nome)}</div><div>TOM: ${esc(docPartyName(d))}</div></div>
      <div class="rp-block"><div class="rp-k">PRODUTO PREDOMINANTE</div><div>${esc(d.proPred)}</div></div>
      ${rpSep()}
      ${!isSimp ? (d.componentes || []).map(c => rpRow(esc(c.xNome), fmtMoney(c.vComp))).join('') : ''}
      ${rpRow('DF-e vinculados', `${(d.infNFe || []).length} NF-e`)}
      ${rpRow('Valor da carga', fmtMoney(d.vCarga))}
      ${rpRow('vTPrest (Total)', fmtMoney(d.vTPrest))}
      ${rpRow('vRec (A receber)', fmtBRL(d.vRec), 'rp-total')}`;
  } else if (d.type === 'mdfe') {
    const v = veiculoById(d.veiculoId);
    const c = d.condutores?.[0];
    body = `
      <div class="rp-block"><div class="rp-k">PERCURSO RODOVIÁRIO</div><div><strong>${esc(d.ufIni)} → ${esc(d.ufFim)}</strong> · tpEmit ${d.tpEmit}${d.tpTransp ? ` · tpTransp ${d.tpTransp}` : ''}</div><div class="rp-sub">${(d.ufPer || []).length ? 'UFPer: ' + d.ufPer.join(' › ') : 'Sem UF intermediária'}</div></div>
      <div class="rp-block"><div class="rp-k">VEÍCULO & CONDUTOR</div><div><strong>${esc(v.placa)}</strong> · ${esc(v.tipo)}</div><div>${esc(c?.nome || '—')} · CPF ${esc(c?.cpf || '')}</div></div>
      ${!isSimp && d.infCIOT?.codigo ? `<div class="rp-block"><div class="rp-k">CIOT VINCULADO</div><div class="mono">${esc(d.infCIOT.codigo)}</div></div>` : ''}
      ${rpSep()}
      ${rpRow('CT-e / NF-e', `${d.qtdCte || 0} / ${d.qtdNfe || 0}`)}
      ${rpRow('Peso total', `${fmtNum(d.pesoKg)} kg`)}
      ${rpRow('VALOR DA CARGA', fmtBRL(d.valor), 'rp-total')}`;
  } else if (d.type === 'ciot') {
    const v = veiculoById(d.veiculoId);
    const mI = munByIbge(d.origem), mF = munByIbge(d.destino);
    const tipoLbl = { '1': 'Lotação', '2': 'Fracionada', '3': 'TAC-Agregado' }[String(d.tipoOperacao)] || 'Lotação';
    body = `
      <div class="rp-block"><div class="rp-k">CONTRATADO (TAC)</div><div><strong>${esc(d.contratado?.nome)}</strong></div><div>${esc(d.contratado?.doc)} · RNTRC ${esc(d.motorista?.rntrc || d.contratado?.rntrc || '')}</div></div>
      <div class="rp-block"><div class="rp-k">VEÍCULO / OPERAÇÃO</div><div><strong>${esc(v.placa)}</strong> · ${v.eixos} eixos · Tipo ${d.tipoOperacao} (${tipoLbl})</div></div>
      <div class="rp-block"><div class="rp-k">ROTA & CARGA</div><div>${esc(mI.nome)}/${mI.uf} → ${esc(mF.nome)}/${mF.uf} (${fmtNum(d.distanciaKm)} km)</div><div class="rp-sub">NCM ${esc(d.ncmCarga)} · ${fmtNum(d.pesoKg)} kg</div></div>
      ${rpSep()}
      ${rpRow('Frete contratado', fmtMoney(d.valor))}
      ${rpRow('Adiantamento', fmtMoney(d.adiantamento))}
      ${rpRow('Vale-Pedágio', fmtMoney(d.pedagio))}
      ${rpRow('Pagamento', `${esc(d.meioPagamento)} · ${d.indPag === '1' ? 'A prazo' : 'À vista'}`)}
      ${rpRow('TOTAL DESEMBOLSO', fmtBRL(Number(d.valor || 0) + Number(d.pedagio || 0)), 'rp-total')}
      ${!isSimp && d.avisoTransportador ? `${rpSep()}<div class="rp-block"><div class="rp-k">AVISO TRANSPORTADOR</div><div>${esc(d.avisoTransportador)}</div></div>` : ''}`;
    qrSeed = '';
  } else {
    const ret = Number(d.irrf || 0) + Number(d.pis || 0) + Number(d.cofins || 0) + Number(d.csll || 0) + Number(d.inss || 0);
    const liq = Math.max(0, Number(d.vServ || d.valor || 0) - ret);
    body = `
      <div class="rp-block"><div class="rp-k">TOMADOR</div><div><strong>${esc(d.tomador?.nome)}</strong></div><div>${esc(d.tomador?.doc)}</div></div>
      <div class="rp-block"><div class="rp-k">SERVIÇO (${esc(d.cTribNac)})</div><div>${esc(d.xDescServ)}</div>${!isSimp ? `<div class="rp-sub">cNBS ${esc(d.cNBS)} · Mun. ${esc(d.cLocPrestacao)}${d.cTribMun ? ` · cTribMun ${esc(d.cTribMun)}` : ''}</div>` : ''}</div>
      ${rpSep()}
      ${rpRow('Valor bruto (vServ)', fmtMoney(d.vServ || d.valor))}
      ${rpRow(`ISSQN (${d.aliq}%)`, fmtMoney((d.vServ || d.valor) * (d.aliq || 0) / 100))}
      ${!isSimp ? rpRow('Retenções federais', '-' + fmtMoney(ret)) : ''}
      ${rpRow('VALOR LÍQUIDO', fmtBRL(liq), 'rp-total')}`;
  }

  const keyStr = d.type === 'ciot' ? (d.codigo ? `${d.codigo}-${d.verif}` : 'SEM CIOT') : fmtChave(d.chave);
  return `
    ${banner}
    <div class="rp-head">
      <div class="rp-logo-name">GerenteMax</div>
      <div class="rp-head-sub">${esc(fil.sigla)} · CNPJ ${esc(fil.cnpj)}</div>
      <div class="rp-head-sub">${esc(fil.cidade)}/${fil.uf}</div>
    </div>
    ${rpSep()}
    <div class="rp-row"><span><strong>${D.aux} · ${esc(docTitle(d))}</strong></span><b>S${d.serie || 1}</b></div>
    <div class="rp-row rp-sub"><span>${fmtDate(d.emissao)} ${fmtTime(d.emissao)}</span><b>${(STATUS[d.status]?.label || '').toUpperCase()}</b></div>
    <div class="rp-mode-tag">${esc(M.tag)}</div>
    ${rpSep()}
    ${body}
    ${rpSep()}
    <div class="rp-key"><div class="rp-k">${d.type === 'ciot' ? 'CÓDIGO CIOT (12+4)' : 'CHAVE DE ACESSO'}</div><div class="rp-key-val">${esc(keyStr)}</div>${d.protocolo ? `<div class="rp-sub">Protocolo: ${esc(d.protocolo)}</div>` : ''}</div>
    <div class="rp-codes">${qrSeed ? `<div class="rp-qr-wrap">${qrSvg(qrSeed, 50)}</div>` : ''}<div class="rp-bc-wrap">${rpBarcodeSvg(d.chave || d.codigo || '0000')}</div></div>
    <div class="rp-foot">GerenteMax Fiscal v1.0 · ${esc(D.orgao)}</div>`;
}

function renderA4Sheet(d) {
  const fil = d.emitente || getFilial();
  const isSim = d.ambiente === 'simulacao';
  const wm = d.status === 'cancelada'
    ? '<div class="wm red">CANCELADO</div>'
    : isSim ? '<div class="wm">SIMULAÇÃO · SEM VALOR FISCAL</div>' : '';

  const a4c = (lbl, val, cls = '') => `<div class="a4-cell ${cls}">${lbl ? `<span class="a4-lbl">${lbl}</span>` : ''}<div class="a4-val">${val}</div></div>`;
  const bar = t => `<div class="a4-sec-bar">${t}</div>`;

  let inner = '';
  if (d.type === 'nfe') {
    const itens = d.itens || [];
    const vProd = itens.reduce((s, it) => s + Number(it.qCom) * Number(it.vUnCom), 0);
    inner = `
      <div class="a4-canhoto">
        <div class="a4-can-main">
          <div class="a4-can-top">RECEBEMOS DE <strong>${esc(fil.razao.toUpperCase())}</strong> OS PRODUTOS DA NF-e INDICADA AO LADO. EMISSÃO: <strong>${fmtDate(d.emissao)}</strong> · TOTAL: <strong>${fmtBRL(d.valor)}</strong></div>
          <div class="a4-can-bot">${a4c('DATA DE RECEBIMENTO', '&nbsp;')}${a4c('IDENTIFICAÇÃO E ASSINATURA DO RECEBEDOR', '&nbsp;')}</div>
        </div>
        <div class="a4-can-stub"><strong>NF-e</strong><span>Nº ${pad(d.numero, 6)}</span><span>Série ${d.serie}</span></div>
      </div>
      <div class="a4-cut"></div>
      <div class="a4-frame">
        <div class="a4-row" style="grid-template-columns:1.15fr .55fr 1.3fr">
          ${a4c('EMITENTE', `<strong>${esc(fil.razao)}</strong><br>${esc(fil.end)}<br>${esc(fil.cidade)} - ${fil.uf} · CNPJ ${esc(fil.cnpj)} · IE ${esc(fil.ie)}`)}
          ${a4c('DANFE', `<div style="text-align:center"><strong style="font-size:13px">DANFE</strong><br>Modelo 55 · Saída (1)<br><strong>Nº ${pad(d.numero, 6)}</strong><br>Série ${d.serie}</div>`, 'c')}
          ${a4c('CHAVE DE ACESSO', `<div class="a4-bc">${a4BarcodeHtml(d.chave)}</div><div class="a4-key mono">${fmtChave(d.chave)}</div>`)}
        </div>
        <div class="a4-row" style="grid-template-columns:1.7fr 1.3fr">
          ${a4c('NATUREZA DA OPERAÇÃO (natOp)', esc(d.natOp))}
          ${a4c('PROTOCOLO DE AUTORIZAÇÃO', esc(d.protocolo || 'Rascunho / Simulação'), 'c')}
        </div>
        ${bar('DESTINATÁRIO / REMETENTE')}
        <div class="a4-row" style="grid-template-columns:2fr 1fr .8fr">
          ${a4c('NOME / RAZÃO SOCIAL', esc(d.destinatario?.nome || ''))}
          ${a4c('CNPJ / CPF (inclui alfanumérico)', `<span class="mono">${esc(d.destinatario?.doc || '')}</span>`)}
          ${a4c('DATA EMISSÃO', fmtDate(d.emissao), 'c')}
        </div>
        ${bar('CÁLCULO DO IMPOSTO')}
        <div class="a4-row" style="grid-template-columns:repeat(5, 1fr)">
          ${a4c('V. PRODUTOS', fmtMoney(vProd), 'r')}
          ${a4c('DESCONTO', fmtMoney(d.desconto || 0), 'r')}
          ${a4c('FRETE', fmtMoney(d.frete || 0), 'r')}
          ${a4c('SEGURO / OUTRAS', fmtMoney(Number(d.seguro || 0) + Number(d.outras || 0)), 'r')}
          ${a4c('VALOR TOTAL DA NOTA (vNF)', `<strong>${fmtMoney(d.valor)}</strong>`, 'r hl')}
        </div>
        ${bar(`DADOS DOS PRODUTOS / SERVIÇOS (${itens.length} item(ns))`)}
        <table class="a4-tbl">
          <thead><tr><th>CÓD.</th><th>DESCRIÇÃO</th><th>NCM</th><th>CFOP</th><th>UN</th><th class="r">QTD.</th><th class="r">V. UNIT.</th><th class="r">V. DESC.</th><th class="r">V. TOTAL</th></tr></thead>
          <tbody>${itens.slice(0, 20).map(it => `<tr><td class="mono">${esc(it.cProd)}</td><td>${esc(it.xProd)}</td><td class="mono c">${onlyDigits(it.ncm)}</td><td class="mono c">${it.cfop || '5102'}</td><td class="c">${esc(it.uCom)}</td><td class="r">${fmtNum(it.qCom, 4)}</td><td class="r">${fmtNum(it.vUnCom, 4)}</td><td class="r">${fmtMoney(it.desconto || 0)}</td><td class="r">${fmtMoney(Number(it.qCom) * Number(it.vUnCom))}</td></tr>`).join('')}</tbody>
        </table>
        ${bar('DADOS ADICIONAIS')}
        ${a4c('INFORMAÇÕES COMPLEMENTARES', esc(d.infCpl || 'Documento gerado pelo protótipo GerenteMax Fiscal v1.0.'))}
      </div>`;
  } else if (d.type === 'cte') {
    const mI = munByIbge(d.munIni), mF = munByIbge(d.munFim);
    inner = `
      <div class="a4-frame">
        <div class="a4-row" style="grid-template-columns:1.1fr .9fr .45fr">
          ${a4c('EMITENTE', `<strong>${esc(fil.razao)}</strong><br>${esc(fil.cidade)} - ${fil.uf} · CNPJ ${esc(fil.cnpj)} · IE ${esc(fil.ie)} · RNTRC ${esc(fil.rntrc)}`)}
          ${a4c('DACTE · MODELO 57 (v4.00)', `<div class="a4-bc">${a4BarcodeHtml(d.chave)}</div><div class="a4-key mono">${fmtChave(d.chave)}</div><div style="margin-top:2px">Nº <strong>${pad(d.numero, 6)}</strong> · Série ${d.serie} · Prot. ${esc(d.protocolo || '—')}</div>`)}
          ${a4c('QR CODE', qrSvg(d.chave, 62), 'c')}
        </div>
        <div class="a4-row" style="grid-template-columns:repeat(4, 1fr)">
          ${a4c('FINALIDADE (tpCTe)', d.tpCTe === '1' ? '1 - Complemento' : d.tpCTe === '3' ? '3 - Substituição' : '0 - Normal', 'c')}
          ${a4c('SERVIÇO (tpServ)', d.tpServ === '1' ? '1 - Subcontratação' : '0 - Normal', 'c')}
          ${a4c('CFOP', d.cfop, 'c')}
          ${a4c('TOMADOR', esc(docPartyName(d)), 'c')}
        </div>
        <div class="a4-row" style="grid-template-columns:1fr 1fr">
          ${a4c('INÍCIO DA PRESTAÇÃO (IBGE)', `${esc(mI.nome)}/${mI.uf} (${mI.ibge})`)}
          ${a4c('TÉRMINO DA PRESTAÇÃO (IBGE)', `${esc(mF.nome)}/${mF.uf} (${mF.ibge})`)}
        </div>
        ${bar('PARTICIPANTES')}
        <div class="a4-row" style="grid-template-columns:1fr 1fr">
          ${a4c('REMETENTE', `<strong>${esc(d.remetente?.nome)}</strong> · CNPJ ${esc(d.remetente?.doc)}`)}
          ${a4c('DESTINATÁRIO', `<strong>${esc(d.destinatario?.nome)}</strong> · CNPJ ${esc(d.destinatario?.doc)}`)}
        </div>
        ${bar('CARGA E VALORES DA PRESTAÇÃO')}
        <div class="a4-row" style="grid-template-columns:1.6fr .8fr .8fr .8fr">
          ${a4c('PRODUTO PREDOMINANTE (proPred)', esc(d.proPred))}
          ${a4c('V. CARGA', fmtMoney(d.vCarga), 'r')}
          ${a4c('TOTAL PREST. (vTPrest)', fmtMoney(d.vTPrest), 'r')}
          ${a4c('A RECEBER (vRec)', `<strong>${fmtMoney(d.vRec)}</strong>`, 'r hl')}
        </div>
        ${bar(`DOCUMENTOS ORIGINÁRIOS (${(d.infNFe || []).length} NF-e)`)}
        <table class="a4-tbl"><thead><tr><th>TIPO</th><th>CHAVE DE ACESSO</th></tr></thead><tbody>${(d.infNFe || []).map(n => `<tr><td class="c">NF-e</td><td class="mono">${fmtChave(n.chave)}</td></tr>`).join('') || '<tr><td colspan="2">Nenhuma NF-e vinculada</td></tr>'}</tbody></table>
      </div>`;
  } else if (d.type === 'mdfe') {
    const v = veiculoById(d.veiculoId);
    inner = `
      <div class="a4-frame">
        <div class="a4-row" style="grid-template-columns:1.1fr 1fr .45fr">
          ${a4c('EMITENTE', `<strong>${esc(fil.razao)}</strong><br>CNPJ ${esc(fil.cnpj)} · IE ${esc(fil.ie)} · RNTRC ${esc(fil.rntrc)}`)}
          ${a4c('DAMDFE · MODELO 58 (v3.00b)', `<div class="a4-bc">${a4BarcodeHtml(d.chave)}</div><div class="a4-key mono">${fmtChave(d.chave)}</div>`)}
          ${a4c('QR CODE', qrSvg(d.chave, 62), 'c')}
        </div>
        <div class="a4-row" style="grid-template-columns:repeat(4, 1fr)">
          ${a4c('TP EMITENTE', d.tpEmit, 'c')}
          ${a4c('TP TRANSP.', d.tpTransp || '—', 'c')}
          ${a4c('ROTA', `${d.ufIni} → ${d.ufFim}`, 'c')}
          ${a4c('CIOT (infCIOT)', esc(d.infCIOT?.codigo || 'NÃO VINCULADO'), 'c hl')}
        </div>
        ${bar('VEÍCULO DE TRAÇÃO E CONDUTOR')}
        <div class="a4-row" style="grid-template-columns:1fr 1fr 1fr">
          ${a4c('PLACA / TIPO', `${esc(v.placa)} · ${esc(v.tipo)}`)}
          ${a4c('TARA (KG)', fmtNum(v.tara), 'r')}
          ${a4c('CONDUTOR', `${esc(d.condutores?.[0]?.nome || '—')} · ${esc(d.condutores?.[0]?.cpf || '')}`)}
        </div>
        ${bar('DESCARGAS E DOCUMENTOS VINCULADOS')}
        <table class="a4-tbl"><thead><tr><th>MUNICÍPIO (IBGE)</th><th>TIPO</th><th>CHAVE</th></tr></thead><tbody>${(d.descargas || []).flatMap(g => (g.docs || []).map(x => `<tr><td>${esc(munByIbge(g.ibge).nome)}/${munByIbge(g.ibge).uf} (${g.ibge})</td><td class="c">${x.tipo}</td><td class="mono">${fmtChave(x.chave)}</td></tr>`)).join('')}</tbody></table>
      </div>`;
  } else if (d.type === 'ciot') {
    const v = veiculoById(d.veiculoId);
    const mI = munByIbge(d.origem), mF = munByIbge(d.destino);
    inner = `
      <div class="a4-frame">
        <div class="a4-row" style="grid-template-columns:1.3fr 1fr">
          ${a4c('CONTRATANTE', `<strong>${esc(fil.razao)}</strong><br>CNPJ ${esc(fil.cnpj)} · RNTRC ${esc(fil.rntrc)}`)}
          ${a4c('COMPROVANTE CIOT · ANTT (DCS PEF v1.1)', `<strong class="mono" style="font-size:12px">${d.codigo ? `${d.codigo}-${d.verif}` : 'SEM CIOT EMITIDO'}</strong><br>Protocolo: ${esc(d.protocolo || '—')}`, 'c hl')}
        </div>
        ${bar('CONTRATADO (TAC) & VEÍCULO')}
        <div class="a4-row" style="grid-template-columns:1.5fr 1fr .8fr">
          ${a4c('CONTRATADO', `<strong>${esc(d.contratado?.nome)}</strong> · ${esc(d.contratado?.doc)}`)}
          ${a4c('VEÍCULO / EIXOS', `${esc(v.placa)} · ${v.eixos} eixos`)}
          ${a4c('TIPO OPERAÇÃO', d.tipoOperacao === '2' ? '2 - Fracionada' : d.tipoOperacao === '3' ? '3 - TAC-Agregado' : '1 - Lotação', 'c')}
        </div>
        ${bar('VIAGEM E VALORES')}
        <div class="a4-row" style="grid-template-columns:1.4fr .7fr .7fr .7fr">
          ${a4c('ORIGEM → DESTINO', `${esc(mI.nome)}/${mI.uf} → ${esc(mF.nome)}/${mF.uf} (${fmtNum(d.distanciaKm)} km)`)}
          ${a4c('FRETE', fmtMoney(d.valor), 'r')}
          ${a4c('PEDÁGIO', fmtMoney(d.pedagio), 'r')}
          ${a4c('PAGAMENTO', `${esc(d.meioPagamento)} (${d.indPag === '1' ? 'A prazo' : 'À vista'})`, 'c')}
        </div>
        ${d.avisoTransportador ? `${bar('AVISO TRANSPORTADOR (ANTT)')}${a4c('', esc(d.avisoTransportador))}` : ''}
      </div>`;
  } else {
    const ret = Number(d.irrf || 0) + Number(d.pis || 0) + Number(d.cofins || 0) + Number(d.csll || 0) + Number(d.inss || 0);
    inner = `
      <div class="a4-frame">
        <div class="a4-row" style="grid-template-columns:.55fr 1.6fr .42fr">
          ${a4c('NFS-e', '<strong style="font-size:12px">NFS-e</strong><br>Padrão Nacional<br>DPS v1.02', 'c')}
          ${a4c('DANFSe · DOCUMENTO AUXILIAR DA NFS-e', `<div class="a4-key mono">${fmtChave(d.chave)}</div><div style="margin-top:2px">DPS nº ${esc(d.nDPS || d.numero)} · Competência ${fmtDate(d.dCompet || d.emissao)}</div>`, 'c')}
          ${a4c('QR CODE', qrSvg(d.chave, 60), 'c')}
        </div>
        ${bar('PRESTADOR E TOMADOR')}
        <div class="a4-row" style="grid-template-columns:1fr 1fr">
          ${a4c('PRESTADOR', `<strong>${esc(fil.razao)}</strong> · CNPJ ${esc(fil.cnpj)} · IM ${esc(fil.im)}`)}
          ${a4c('TOMADOR', `<strong>${esc(d.tomador?.nome)}</strong> · ${esc(d.tomador?.doc)}`)}
        </div>
        ${bar('SERVIÇO PRESTADO')}
        <div class="a4-row" style="grid-template-columns:1fr 1fr 1fr">
          ${a4c('cTribNac', esc(d.cTribNac), 'c')}
          ${a4c('cTribMun', esc(d.cTribMun || '— (vedado para MEI / não inf.)'), 'c')}
          ${a4c('cNBS', esc(d.cNBS || '—'), 'c')}
        </div>
        ${a4c('DESCRIÇÃO (xDescServ)', esc(d.xDescServ))}
        ${bar('VALORES E RETENÇÕES')}
        <div class="a4-row" style="grid-template-columns:repeat(4, 1fr)">
          ${a4c('VALOR BRUTO', fmtMoney(d.vServ || d.valor), 'r')}
          ${a4c(`ISSQN (${d.aliq}%)`, fmtMoney((d.vServ || d.valor) * (d.aliq || 0) / 100), 'r')}
          ${a4c('RETENÇÕES FEDERAIS', fmtMoney(ret), 'r')}
          ${a4c('VALOR LÍQUIDO', `<strong>${fmtMoney(Math.max(0, (d.vServ || d.valor) - ret))}</strong>`, 'r hl')}
        </div>
      </div>`;
  }

  return `<div class="paper-wrap"><div class="paper doc-a4">${wm}${inner}<div class="a4-meta-foot"><span>Impresso em ${fmtDT(TODAY)}</span><span>GerenteMax Fiscal · Especificação v1.0</span></div></div></div>`;
}

function openPrintModal(d, initialView = 'thermal') {
  const D = DOCS[d.type];
  let view = initialView === 'a4' ? 'a4' : 'thermal';
  let mode = 'comp';
  let state = 'ready';
  let hasPrintedOnce = false;
  let timers = [];
  let cleanupDrag = null;
  const clearAllTimers = () => { timers.forEach(t => clearTimeout(t)); timers = []; };

  const thermalStage = `
    <div class="rp-stage">
      <div class="rp-machine" data-rp-machine>
        <div class="rp-lcd">
          <div class="rp-lcd-l"><small data-rp-sub>${esc(D.aux)} · ${esc(D.sigla)}</small><strong>${fmtBRL(d.valor)}</strong></div>
          <div class="rp-lcd-r"><span data-rp-status>Pronto</span><i class="rp-led" data-rp-led></i></div>
        </div>
        <div class="rp-keys" role="radiogroup" aria-label="Modo de emissão">
          ${RP_MODES.map(m => `<button type="button" role="radio" aria-checked="${m.id === mode}" class="rp-keycap ${m.id === mode ? 'is-on' : ''}" data-rp-mode="${m.id}">${m.label}</button>`).join('')}
        </div>
        <button type="button" class="rp-btn" data-rp-action>Imprimir ${esc(D.aux)}</button>
        <div class="rp-slot"><div class="rp-stub" data-rp-stub></div></div>
      </div>
      <div class="rp-paper-zone">
        <div class="rp-slot-shadow" data-rp-shadow></div>
        <div class="rp-paper-window" data-rp-window>
          <div class="rp-paper" data-rp-paper>${renderThermalReceipt(d, mode)}</div>
        </div>
      </div>
      <p class="rp-hint" data-rp-hint>Aguardando impressão…</p>
    </div>`;

  const body = `
    <div class="pv-switch-bar">
      <div class="seg" role="tablist" aria-label="Formato de impressão" data-pv-switch>
        <button type="button" role="tab" aria-selected="${view === 'thermal'}" class="${view === 'thermal' ? 'active' : ''}" data-pv="thermal">${icon('printer', 14)}Térmica (80mm)</button>
        <button type="button" role="tab" aria-selected="${view === 'a4'}" class="${view === 'a4' ? 'active' : ''}" data-pv="a4">${icon('fileText', 14)}Folha A4 (${esc(D.aux)})</button>
      </div>
    </div>
    <div class="pv-pane" data-pv-pane="thermal" ${view === 'a4' ? 'hidden' : ''}>${thermalStage}</div>
    <div class="pv-pane" data-pv-pane="a4" ${view === 'thermal' ? 'hidden' : ''}>${renderA4Sheet(d)}</div>`;

  const subFor = v => v === 'a4' ? `Padrão oficial ${D.modelo} · Pré-visualização A4` : `Impressora térmica 80mm · ${D.modelo}`;

  Modal.open({
    title: `${D.aux} · ${docTitle(d)}`,
    subtitle: subFor(view),
    icon: 'printer',
    size: view === 'a4' ? 'xl pv-modal is-a4' : 'rp-modal pv-modal',
    body,
    actions: [
      { label: 'Fechar' },
      { label: 'Baixar PDF', icon: 'download', onClick: () => { toast({ title: 'PDF gerado', msg: `${D.aux}_${d.numero || 'doc'}_${view === 'a4' ? 'A4' : 'termica'}.pdf` }); return false; } },
      { label: 'Enviar para impressora', kind: 'primary', icon: 'printer', onClick: () => { toast({ title: 'Enviado para impressão', msg: view === 'a4' ? `${D.aux} A4 · Expedição` : 'Impressora térmica 80mm' }); return false; } }
    ],
    onMount(m) {
      const pvBtns = $$('[data-pv-switch] [data-pv]', m);
      const paneT = $('[data-pv-pane="thermal"]', m);
      const paneA = $('[data-pv-pane="a4"]', m);
      const subEl = $('.modal-titles p', m);
      const mBody = $('.modal-body', m);
      const machine = $('[data-rp-machine]', m);
      const stEl = $('[data-rp-status]', m);
      const ledEl = $('[data-rp-led]', m);
      const lcdSub = $('[data-rp-sub]', m);
      const btnEl = $('[data-rp-action]', m);
      const keys = $$('[data-rp-mode]', m);
      const stubEl = $('[data-rp-stub]', m);
      const shadowEl = $('[data-rp-shadow]', m);
      const winEl = $('[data-rp-window]', m);
      const paperEl = $('[data-rp-paper]', m);
      const hintEl = $('[data-rp-hint]', m);

      const syncUI = () => {
        const mi = RP_MODES.find(x => x.id === mode) || RP_MODES[3];
        lcdSub.textContent = `${D.aux} · ${mi.label}`;
        paperEl.dataset.state = state;
        stubEl.classList.toggle('show', state === 'torn');
        shadowEl.classList.toggle('show', state === 'printing' || state === 'printed');
        keys.forEach(k => { const on = k.dataset.rpMode === mode; k.classList.toggle('is-on', on); k.setAttribute('aria-checked', String(on)); k.disabled = state !== 'ready'; });
        if (state === 'ready') { stEl.textContent = 'Pronto'; ledEl.className = 'rp-led'; btnEl.textContent = `Imprimir ${D.aux}`; btnEl.disabled = false; hintEl.textContent = 'Escolha a via e clique em imprimir.'; }
        else if (state === 'printing') { stEl.textContent = 'Imprimindo'; ledEl.className = 'rp-led is-busy'; btnEl.textContent = 'Imprimindo…'; btnEl.disabled = true; hintEl.textContent = 'Alimentando papel térmico…'; }
        else if (state === 'printed') { stEl.textContent = 'Puxe p/ destacar'; ledEl.className = 'rp-led'; btnEl.textContent = 'Destacar via'; btnEl.disabled = false; hintEl.textContent = 'Arraste para baixo ou clique em “Destacar via”.'; }
        else { stEl.textContent = 'Destacado'; ledEl.className = 'rp-led'; btnEl.textContent = 'Nova impressão'; btnEl.disabled = false; hintEl.textContent = 'Via destacada! Clique em “Nova impressão” para trocar.'; }
      };

      const startPrint = () => {
        if (state === 'printing') return;
        clearAllTimers();
        state = 'printing';
        paperEl.innerHTML = renderThermalReceipt(d, mode);
        paperEl.classList.remove('is-torn', 'is-dragging');
        paperEl.style.transition = 'none';
        paperEl.style.transform = 'translate3d(0, -100%, 0)';
        paperEl.style.opacity = '1';
        winEl.classList.remove('is-open');
        void paperEl.offsetHeight;
        syncUI();
        const steps = 20, stepMs = 105;
        for (let i = 1; i <= steps; i++) {
          timers.push(setTimeout(() => {
            paperEl.style.transition = `transform ${stepMs - 15}ms cubic-bezier(.22,1,.36,1)`;
            paperEl.style.transform = `translate3d(0, ${(-100 + (i / steps) * 100).toFixed(2)}%, 0)`;
            machine.classList.remove('is-jiggle'); void machine.offsetWidth; machine.classList.add('is-jiggle');
            if (i === steps) {
              timers.push(setTimeout(() => { machine.classList.remove('is-jiggle'); state = 'printed'; paperEl.style.transition = ''; paperEl.style.transform = 'translate3d(0, 0, 0)'; syncUI(); }, 120));
            }
          }, i * stepMs));
        }
      };

      const tearOff = () => {
        if (state !== 'printed') return;
        clearAllTimers();
        state = 'torn';
        winEl.classList.add('is-open');
        paperEl.classList.add('is-torn');
        paperEl.style.transition = 'transform .4s cubic-bezier(.16,1,.3,1)';
        paperEl.style.transform = 'translate3d(0, 34px, 0) rotate(-2.1deg)';
        syncUI();
      };

      const resetPrinter = () => {
        clearAllTimers();
        state = 'ready';
        paperEl.classList.remove('is-torn');
        paperEl.style.transition = 'transform .24s ease, opacity .22s ease';
        paperEl.style.transform = 'translate3d(0, 44px, 0) rotate(-2.8deg)';
        paperEl.style.opacity = '0';
        stubEl.classList.remove('show');
        syncUI();
        timers.push(setTimeout(() => {
          winEl.classList.remove('is-open');
          paperEl.style.transition = 'none';
          paperEl.style.transform = 'translate3d(0, -100%, 0)';
          paperEl.style.opacity = '1';
        }, 240));
      };

      keys.forEach(k => k.onclick = () => { if (state === 'ready') { mode = k.dataset.rpMode; syncUI(); } });
      btnEl.onclick = () => { if (state === 'ready') startPrint(); else if (state === 'printed') tearOff(); else if (state === 'torn') resetPrinter(); };

      let dragging = false, sx = 0, sy = 0;
      const onDown = e => { if (state !== 'printed') return; dragging = true; sx = e.clientX; sy = e.clientY; paperEl.style.transition = 'none'; try { paperEl.setPointerCapture(e.pointerId); } catch {} };
      const onMove = e => {
        if (!dragging || state !== 'printed') return;
        const dy = Math.max(0, e.clientY - sy), dx = e.clientX - sx;
        if (dy >= 72) { dragging = false; tearOff(); return; }
        paperEl.style.transform = `translate3d(${(dx * 0.14).toFixed(1)}px, ${(dy * 0.36).toFixed(1)}px, 0) rotate(${Math.max(-5, Math.min(5, -dx * 0.04)).toFixed(2)}deg)`;
      };
      const onUp = () => { if (!dragging) return; dragging = false; if (state === 'printed') { paperEl.style.transition = 'transform .3s cubic-bezier(.16,1,.3,1)'; paperEl.style.transform = 'translate3d(0, 0, 0)'; } };
      paperEl.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      cleanupDrag = () => { paperEl.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };

      const switchView = next => {
        if (next === view) return;
        if (view === 'thermal' && state === 'printing') { clearAllTimers(); machine.classList.remove('is-jiggle'); state = 'printed'; paperEl.style.transition = ''; paperEl.style.transform = 'translate3d(0, 0, 0)'; syncUI(); }
        view = next;
        pvBtns.forEach(b => { const on = b.dataset.pv === view; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
        paneT.hidden = view !== 'thermal';
        paneA.hidden = view !== 'a4';
        m.classList.toggle('xl', view === 'a4');
        m.classList.toggle('is-a4', view === 'a4');
        m.classList.toggle('rp-modal', view === 'thermal');
        if (subEl) subEl.textContent = subFor(view);
        if (mBody) mBody.scrollTop = 0;
        if (view === 'thermal' && !hasPrintedOnce) { hasPrintedOnce = true; timers.push(setTimeout(startPrint, 180)); }
      };
      pvBtns.forEach(b => b.onclick = () => switchView(b.dataset.pv));

      syncUI();
      if (view === 'thermal') { hasPrintedOnce = true; timers.push(setTimeout(startPrint, 200)); }
    },
    onClose() { clearAllTimers(); if (cleanupDrag) cleanupDrag(); }
  });
}
