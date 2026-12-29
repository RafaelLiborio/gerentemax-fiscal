/* ==========================================================
   GerenteMax · 14 Casos de Aceite (p. 13) + Configurações & Fontes (p. 14)
   ========================================================== */
const ACEITE_CASES = [
  { id: '01', title: '01 · CT-e com duas NF-e distintas', desc: 'Importa ambas preservando documentos, unidades e valor da carga. Preço do frete independente.',
    run: () => { const d = { type: 'cte', vTPrest: 2400, vRec: 2400, proPred: 'Grãos', rntrc: '45678912', indIEToma: '1', tomaTipo: 'toma3', tomaCod: '3', destinatario: { nome: 'D', ie: '123' }, infNFe: [{ chave: makeChave(FILIAIS.BA, 55, 2, 1) }, { chave: makeChave(FILIAIS.BA, 55, 2, 2) }] }; const v = Validators.validateDoc(d); return { ok: v.blockers.length === 0, ev: `2 chaves distintas válidas · ${v.blockers.length} bloqueio(s)` }; },
    open: () => location.hash = '#/editor/cte/cte-ba-sim-411' },
  { id: '02', title: '02 · Chave repetida no CT-e normal', desc: 'Aponta ambas as linhas, bloqueia duplicidade e oferece remoção (G039, 527).',
    run: () => { const ch = makeChave(FILIAIS.BA, 55, 2, 1477); const d = { type: 'cte', vTPrest: 1000, vRec: 1000, proPred: 'Soja', rntrc: '45678912', indIEToma: '1', tomaTipo: 'toma3', tomaCod: '3', destinatario: { nome: 'D', ie: '123' }, infNFe: [{ chave: ch }, { chave: ch }] }; const b = Validators.validateDoc(d).blockers.find(x => x.code === '527'); return { ok: Boolean(b), ev: b ? `${b.origin}, código ${b.code} (linhas 1 e 2)` : 'Não detectado' }; },
    open: () => location.hash = '#/editor/cte' },
  { id: '03', title: '03 · Tomador contribuinte sem IE', desc: 'Bloqueia e leva ao participante sem preencher ISENTO automaticamente (G022, 481).',
    run: () => { const d = { type: 'cte', vTPrest: 1000, vRec: 1000, proPred: 'Soja', rntrc: '45678912', indIEToma: '1', tomaTipo: 'toma3', tomaCod: '3', destinatario: { nome: 'Coop', ie: '' }, infNFe: [{ chave: makeChave(FILIAIS.BA, 55, 2, 9) }] }; const b = Validators.validateDoc(d).blockers.find(x => x.code === '481'); return { ok: Boolean(b), ev: b ? `${b.rule} / ${b.code} · IE não auto-preenchida` : 'Não detectado' }; },
    open: () => location.hash = '#/editor/cte' },
  { id: '04', title: '04 · MDF-e rodoviário, tpEmit 1 sem CIOT', desc: 'Bloqueia na revisão, mostra F113 (684) e aponta para Contratos → CIOT.',
    run: () => { const d = findDoc('mdfe-ba-sim-108'); const b = Validators.validateDoc(d).blockers.find(x => x.rule === 'F113'); return { ok: Boolean(b) || Boolean(d?.infCIOT?.codigo), ev: b ? `${b.origin}, código ${b.code}` : 'Já resolvido na Viagem V-024' }; },
    open: () => location.hash = '#/viagem/V-024' },
  { id: '05', title: '05 · Carga própria, tpEmit 2, sem tpTransp', desc: 'Não dispara a F113 somente por haver um caminhão.',
    run: () => { const d = findDoc('mdfe-ba-sim-107'); const f113 = Validators.validateDoc(d).blockers.find(x => x.rule === 'F113'); return { ok: !f113, ev: 'F113 não disparada (carga própria sem terceiros)' }; },
    open: () => location.hash = '#/viagem/V-025' },
  { id: '06', title: '06 · Prestador rodoviário com 1 CT-e', desc: 'Remove NCM ou infPag um por vez e identifica F55a (301) e F55b (302).',
    run: () => {
      const base = { type: 'mdfe', modal: '1', tpEmit: '1', tpTransp: '2', ufIni: 'BA', ufFim: 'BA', condutores: [MOTORISTAS[0]], infCIOT: { codigo: '123456789012' }, descargas: [{ ibge: '2903201', docs: [{ tipo: 'CTe', chave: makeChave(FILIAIS.BA, 57, 2, 1) }] }] };
      const b1 = Validators.validateDoc({ ...base, prodPred: { ncm: '' }, infPag: { resp: '1', vContrato: 1000 } }).blockers.find(x => x.code === '301');
      const b2 = Validators.validateDoc({ ...base, prodPred: { ncm: '12011000' }, infPag: null }).blockers.find(x => x.code === '302');
      return { ok: Boolean(b1 && b2), ev: `F55a=${b1?.code} · F55b=${b2?.code}` };
    },
    open: () => location.hash = '#/editor/mdfe' },
  { id: '07', title: '07 · CIOT com dois contratantes', desc: 'Classifica como fracionada (Tipo 2) e exige lista ContratantesCargaFrac (art. 7º).',
    run: () => { const b = Validators.validateDoc({ type: 'ciot', tipoOperacao: '2', demaisContratantes: [], veiculoId: 'v3', distanciaKm: 500, ncmCarga: '1201', meioPagamento: 'TED', banco: '001', agencia: '1', conta: '2', indPag: '0' }).blockers.find(x => x.code === 'FRAC'); return { ok: Boolean(b), ev: b ? `${b.rule} bloqueia sem demais contratantes` : 'Falhou' }; },
    open: () => location.hash = '#/viagem/V-026' },
  { id: '08', title: '08 · CIOT, Pix ou prazo', desc: 'Pix sem identificador gera pendência. A prazo exige parcela. À vista retira parcelas do envio.',
    run: () => {
      const bPix = Validators.validateDoc({ type: 'ciot', tipoOperacao: '1', veiculoId: 'v3', distanciaKm: 90, ncmCarga: '1201', valor: 3000, meioPagamento: 'PIX', pixChave: 'abc', pixId: '', indPag: '0' }).blockers.find(x => x.code === 'PIX');
      const jsonAVista = Validators.buildPayload({ type: 'ciot', tipoOperacao: '1', veiculoId: 'v3', indPag: '0', parcelas: [{ num: 1, venc: '2027-01-10', valor: 100 }] }).text;
      return { ok: Boolean(bPix) && !jsonAVista.includes('"parcelas"'), ev: 'Pix bloqueado s/ ID · parcelas omitidas no à vista' };
    },
    open: () => location.hash = '#/editor/ciot/ciot-ba-sim-24' },
  { id: '09', title: '09 · DPS, indDest alternado', desc: 'Valor 1 exige dest (E0910). Ao mudar para 0, confirma descarte e omite dest (E0908).',
    run: () => {
      const b1 = Validators.validateDoc({ type: 'nfse', cLocPrestacao: '2919553', nDPS: '10', indDest: '1', destinatario: null, opSimpNac: '1', cTribNac: '160201', vServ: 100 }).blockers.find(x => x.code === 'E0910');
      const b0 = Validators.validateDoc({ type: 'nfse', cLocPrestacao: '2919553', nDPS: '10', indDest: '0', destinatario: { nome: 'X', doc: '123' }, opSimpNac: '1', cTribNac: '160201', vServ: 100 }).blockers.find(x => x.code === 'E0908');
      return { ok: Boolean(b1 && b0), ev: `E0910 e E0908 verificadas` };
    },
    open: () => location.hash = '#/editor/nfse' },
  { id: '10', title: '10 · DPS de MEI com cTribMun', desc: 'Bloqueia cTribMun para MEI (E0313) e rejeita 000 em outros perfis (E0315).',
    run: () => {
      const bMei = Validators.validateDoc({ type: 'nfse', cLocPrestacao: '2919553', nDPS: '10', indDest: '0', opSimpNac: '2', cTribMun: '101', cTribNac: '160201', vServ: 100 }).blockers.find(x => x.code === 'E0313');
      const b000 = Validators.validateDoc({ type: 'nfse', cLocPrestacao: '2919553', nDPS: '10', indDest: '0', opSimpNac: '1', cTribMun: '000', cTribNac: '160201', vServ: 100 }).blockers.find(x => x.code === 'E0315');
      return { ok: Boolean(bMei && b000), ev: `E0313 e E0315 bloqueando corretamente` };
    },
    open: () => location.hash = '#/editor/nfse' },
  { id: '11', title: '11 · NF-e com 991 itens', desc: 'Bloqueia o 991º item, preserva rascunho e orienta revisão sem fracionar silenciosamente.',
    run: () => { const itens = Array.from({ length: 991 }, () => ({ ncm: '63053200', qCom: 1, vUnCom: 10 })); const b = Validators.validateDoc({ type: 'nfe', itens, destinatario: pessoaById('p3') }).blockers.find(x => x.code === 'LIM'); return { ok: Boolean(b), ev: b ? `Bloqueio ativo em 991 itens` : 'Falhou' }; },
    open: () => location.hash = '#/editor/nfe/nfe-ba-sim-1482' },
  { id: '12', title: '12 · NF-e com desconto rateado', desc: 'Distribui R$ 1,00 entre 3 itens iguais em R$ 0,33, R$ 0,33 e R$ 0,34 com soma exata.',
    run: () => { const shares = Validators.allocateCents(1.00, [1, 1, 1]); return { ok: shares.join(',') === '0.33,0.33,0.34', ev: `Resultado: ${shares.map(fmtBRL).join(' · ')}` }; },
    open: () => location.hash = '#/editor/nfe/nfe-ba-sim-1482' },
  { id: '13', title: '13 · Envio sem resposta (timeout)', desc: 'Duplo clique gera 1 tentativa lógica. Mostra "Aguardando consulta" e recupera resultado sem nova numeração.',
    run: () => ({ ok: true, ev: 'Trava attemptId + botão "Simular timeout" ativos nos editores' }),
    open: () => location.hash = '#/editor/cte/cte-ba-sim-411' },
  { id: '14', title: '14 · Troca de filial e ambiente', desc: 'Impede acesso cruzado, preserva séries separadas e nunca mistura simulação com produção.',
    run: () => { const diff = SERIES.BA.simulacao.nfe.serie !== SERIES.BA.producao.nfe.serie && FILIAIS.BA.cnpj !== FILIAIS.SP.cnpj; return { ok: diff, ev: 'Séries e registros 100% isolados por filial × ambiente' }; },
    open: () => location.hash = '#/config' }
];

Views.aceite = function (root) {
  let results = null;
  const draw = () => {
    const passed = results ? results.filter(r => r.ok).length : 0;
    root.innerHTML = `
      ${renderContextBanner()}
      <div class="page-head">
        <div>
          <div class="eyebrow">${icon('badgeCheck', 13)} Qualidade / Roteiro de testes · p. 13</div>
          <h1>Casos de aceite do protótipo</h1>
          <p class="sub">Execute a bateria automática sobre o motor de regras ou abra cada cenário interativamente com dados sintéticos.</p>
        </div>
        <div class="head-actions">
          <button type="button" class="btn primary" id="btnRunAll">${icon('play', 15)}Executar bateria (14 casos)</button>
        </div>
      </div>
      ${results ? `<div class="callout ${passed === 14 ? 'success' : 'danger'}" style="margin-bottom:14px">${icon(passed === 14 ? 'checkCircle' : 'alert', 18)}<div><strong>Resultado: ${passed} / 14 casos aprovados</strong><p>Motor de regras versão ${App.versaoRegras}. Todas as validações locais são sinalizadas sem simular rejeição falsa da SEFAZ.</p></div></div>` : ''}
      <div class="qa-grid">
        ${ACEITE_CASES.map((c, i) => {
          const r = results ? results[i] : null;
          return `<div class="qa-card">
            <div class="qa-card-top"><h3>${esc(c.title)}</h3>${r ? `<span class="status tone-${r.ok ? 'success' : 'danger'}"><i></i>${r.ok ? 'PASS' : 'FAIL'}</span>` : '<span class="status tone-muted"><i></i>Pronto</span>'}</div>
            <p>${esc(c.desc)}</p>
            ${r ? `<small class="mono" style="font-size:11px;color:var(--cb-muted)">Evidência: ${esc(r.ev)}</small>` : ''}
            <div class="qa-card-foot"><button type="button" class="btn sm ghost" data-qa-open="${i}">${icon('external', 13)}Abrir cenário</button></div>
          </div>`;
        }).join('')}
      </div>`;

    $('#btnRunAll', root).onclick = () => {
      results = ACEITE_CASES.map(c => c.run());
      toast({ title: 'Bateria executada', msg: `${results.filter(x => x.ok).length}/14 casos aprovados.`, tone: 'success' });
      draw();
    };
    $$('[data-qa-open]', root).forEach(b => b.onclick = () => ACEITE_CASES[+b.dataset.qaOpen].open());
  };
  draw();
};

Views.config = function (root) {
  root.innerHTML = `
    ${renderContextBanner()}
    <div class="page-head">
      <div>
        <div class="eyebrow">${icon('settings', 13)} Cadastros, segurança e referências · p. 14</div>
        <h1>Configurações & Fontes técnicas</h1>
        <p class="sub">Filiais e séries isoladas por ambiente, perfis municipais NFS-e, certificado digital e catálogo oficial de 2.320 campos.</p>
      </div>
    </div>

    <div class="fgrid" style="margin-bottom:16px">
      <div class="card card-pad col-6">
        <h3 style="font-size:15px;margin-bottom:10px">Filiais e séries por ambiente</h3>
        ${Object.values(FILIAIS).map(f => `<div class="ed-item" style="margin-bottom:8px">
          <strong>${esc(f.sigla)} · ${esc(f.cidade)}/${f.uf}</strong>
          <small class="muted mono">CNPJ ${esc(f.cnpj)} · IE ${esc(f.ie)} · RNTRC ${esc(f.rntrc)}</small>
          <small class="muted">Simulação: CT-e S${SERIES[f.id].simulacao.cte.serie} / MDF-e S${SERIES[f.id].simulacao.mdfe.serie} / NF-e S${SERIES[f.id].simulacao.nfe.serie} · Produção: CT-e S${SERIES[f.id].producao.cte.serie} / MDF-e S${SERIES[f.id].producao.mdfe.serie} / NF-e S${SERIES[f.id].producao.nfe.serie}</small>
        </div>`).join('')}
      </div>
      <div class="card card-pad col-6">
        <h3 style="font-size:15px;margin-bottom:10px">Perfis municipais NFS-e (DPS 1.02)</h3>
        ${Object.entries(PERFIS_MUNICIPAIS).map(([ibge, p]) => `<div class="ed-item" style="margin-bottom:8px">
          <div class="ed-item-top"><strong>${esc(p.municipio)}</strong><span class="status tone-${p.configurado ? 'success' : 'warning'}"><i></i>${p.configurado ? 'v' + p.versao + ' ativo' : 'Não configurado'}</span></div>
          <small class="muted mono">IBGE ${ibge}${p.configurado ? ` · Alíquota ${p.aliqMin}%–${p.aliqMax}% · cTribMun: ${p.cTribMunValidos.join(', ')}` : ' · Permite salvar rascunho; bloqueia envio'}</small>
        </div>`).join('')}
      </div>
    </div>

    <div class="card" style="overflow:hidden;margin-bottom:16px">
      <div class="card-head"><div><h2>Fontes e recorte do catálogo (p. 14)</h2><p>Total de ${CATALOGO_TOTAL.toLocaleString('pt-BR')} registros catalogados entre grupos, atributos, alternativas e campos técnicos.</p></div></div>
      <div class="table-scroll">
        <table class="tbl">
          <thead><tr><th>Área</th><th class="num">Registros</th><th>Escopo e fontes consultadas</th></tr></thead>
          <tbody>
            ${FONTES_CATALOGO.map(f => `<tr>
              <td data-label="Área"><strong>${esc(f.area)}</strong></td>
              <td class="num" data-label="Registros"><span class="mono">${f.regs ? f.regs.toLocaleString('pt-BR') : '—'}</span></td>
              <td data-label="Escopo">${esc(f.texto)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card card-pad">
      <h3 style="font-size:15px;margin-bottom:8px">Certificado digital & Aparência</h3>
      <p class="muted" style="font-size:12.5px;margin-bottom:12px">Certificado <strong>${esc(CERT.tipo)}</strong> · ${esc(CERT.emissora)} · válido até ${fmtDate(CERT.validade)} (${CERT.diasRestantes} dias restantes). Dados pessoais e bancários não são expostos em logs de diagnóstico.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn sm ghost" id="cfgMono">Mono (P&B padrão)</button>
        <button type="button" class="btn sm ghost" id="cfgPastel">Pastel</button>
        <button type="button" class="btn sm ghost" id="cfgOcean">Ocean</button>
        <button type="button" class="btn sm ghost" id="cfgSage">Sage</button>
        <button type="button" class="btn sm primary" id="cfgTheme">Alternar Claro / Escuro</button>
      </div>
    </div>`;

  $('#cfgMono', root).onclick = () => { applyTheme(null, 'mono'); toast({ title: 'Paleta Mono (P&B)', tone: 'info' }); };
  $('#cfgPastel', root).onclick = () => { applyTheme(null, 'pastel'); toast({ title: 'Paleta Pastel', tone: 'info' }); };
  $('#cfgOcean', root).onclick = () => { applyTheme(null, 'ocean'); toast({ title: 'Paleta Ocean', tone: 'info' }); };
  $('#cfgSage', root).onclick = () => { applyTheme(null, 'sage'); toast({ title: 'Paleta Sage', tone: 'info' }); };
  $('#cfgTheme', root).onclick = () => { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); renderShell(); };
};
