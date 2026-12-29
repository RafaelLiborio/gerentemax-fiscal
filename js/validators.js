/* ==========================================================
   GerenteMax · Motor puro de validações locais, cálculos e XML/JSON
   SEMPRE distingue "Validação local baseada na <regra>" de rejeição oficial.
   ========================================================== */
const Validators = (function () {
  const charValAlfa = ch => {
    const code = ch.charCodeAt(0);
    // Padrão Receita Federal 2026 (CNPJ alfanumérico): ASCII - 48
    if (code >= 48 && code <= 57) return code - 48;
    if (code >= 65 && code <= 90) return code - 48;
    return -1;
  };

  function validateCPF(raw) {
    const d = onlyDigits(raw);
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    let s = 0;
    for (let i = 0; i < 9; i++) s += +d[i] * (10 - i);
    let r = (s * 10) % 11;
    if (r === 10) r = 0;
    if (r !== +d[9]) return false;
    s = 0;
    for (let i = 0; i < 10; i++) s += +d[i] * (11 - i);
    r = (s * 10) % 11;
    if (r === 10) r = 0;
    return r === +d[10];
  }

  function validateCNPJ(raw) {
    const clean = String(raw || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (clean.length !== 14) return false;
    if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(clean)) return false;
    if (/^(\w)\1{13}$/.test(clean)) return false;
    const calc = (base, weights) => {
      let sum = 0;
      for (let i = 0; i < weights.length; i++) {
        const v = charValAlfa(base[i]);
        if (v < 0) return -1;
        sum += v * weights[i];
      }
      const mod = sum % 11;
      return mod < 2 ? 0 : 11 - mod;
    };
    const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const d1 = calc(clean.slice(0, 12), w1);
    const d2 = calc(clean.slice(0, 12) + d1, w2);
    return d1 >= 0 && d2 >= 0 && d1 === +clean[12] && d2 === +clean[13];
  }

  function validateChave44(raw, expectedMod = null) {
    const d = onlyDigits(raw);
    if (d.length !== 44) return { ok: false, msg: `Chave deve conter 44 dígitos (atual: ${d.length}).` };
    if (expectedMod && d.slice(20, 22) !== String(expectedMod)) {
      return { ok: false, msg: `Modelo na chave (${d.slice(20, 22)}) diverge do esperado (${expectedMod}).` };
    }
    const dv = mod11DV(d.slice(0, 43));
    if (dv !== +d[43]) return { ok: false, msg: `Dígito verificador inválido (esperado ${dv}, informado ${d[43]}).` };
    return { ok: true, cUF: d.slice(0, 2), aamm: d.slice(2, 6), cnpj: d.slice(6, 20), mod: d.slice(20, 22) };
  }

  /* Rateio exato em centavos (p. 11 & Caso 12: R$ 1,00 / [1,1,1] => [0.33, 0.33, 0.34]) */
  function allocateCents(totalAmount, weights) {
    const totalCents = Math.round(Number(totalAmount || 0) * 100);
    if (!weights || !weights.length || totalCents === 0) return (weights || []).map(() => 0);
    const sumW = weights.reduce((s, w) => s + Math.max(0, Number(w || 0)), 0) || weights.length;
    const raw = weights.map(w => (Math.max(0, Number(w || 0)) / sumW) * totalCents);
    const floored = raw.map(x => Math.floor(x));
    let remainder = totalCents - floored.reduce((s, x) => s + x, 0);
    // Ajuste rastreável no último item (conforme exemplo R$ 0,33 / R$ 0,33 / R$ 0,34)
    if (remainder > 0) {
      floored[floored.length - 1] += remainder;
    } else if (remainder < 0) {
      floored[floored.length - 1] += remainder;
    }
    return floored.map(c => +(c / 100).toFixed(2));
  }

  /* Cálculo separado de Piso Mínimo ANTT (p. 9) */
  function calcPisoMinimoANTT({ distanciaKm = 0, eixos = 5, tipoCarga = 'Granel sólido', altoDesempenho = false, retornoVazio = false }) {
    const km = Math.max(0, Number(distanciaKm || 0));
    const ax = Math.max(2, Number(eixos || 5));
    const coef = { 'Granel sólido': 1.18, 'Granel líquido': 1.24, 'Frigorificada': 1.42, 'Carga geral': 1.12, 'Perigosa': 1.55 }[tipoCarga] || 1.15;
    const baseKm = km * (ax * 0.92) * coef * (altoDesempenho ? 1.12 : 1);
    const cargaDescarga = 280 + ax * 36;
    const retorno = retornoVazio ? baseKm * 0.35 : 0;
    return {
      baseKm: +baseKm.toFixed(2),
      cargaDescarga: +cargaDescarga.toFixed(2),
      retorno: +retorno.toFixed(2),
      total: +(baseKm + cargaDescarga + retorno).toFixed(2)
    };
  }

  function validateCTe(d, res) {
    const pushB = (section, fieldId, code, rule, title, msg, extra = {}) => res.blockers.push({ section, fieldId, code, rule, title, msg, origin: `Validação local baseada na ${rule}`, ...extra });
    const pushW = (section, fieldId, code, rule, title, msg) => res.warnings.push({ section, fieldId, code, rule, title, msg, origin: `Alerta local (${rule})` });

    // G048 / 531: vRec não pode ser maior que vTPrest
    const vT = Number(d.vTPrest || 0);
    const vR = Number(d.vRec || 0);
    if (vR > vT + 0.001) {
      const excesso = +(vR - vT).toFixed(2);
      pushB('06 · Valores', 'f-vRec', '531', 'G048', 'Valor a receber excede o total da prestação',
        `vRec (${fmtBRL(vR)}) excede vTPrest (${fmtBRL(vT)}) em ${fmtBRL(excesso)}. Corrija manualmente — o sistema nunca reduz o valor automaticamente.`);
    }

    // Percurso: município igual
    if (d.munIni && d.munFim && d.munIni === d.munFim) {
      pushW('02 · Percurso', 'f-munFim', 'ISS', 'LC 116/2003', 'Município inicial igual ao final',
        'A prestação começa e termina no mesmo município. Avalie se a operação pertence ao ISS (NFS-e) em vez do CT-e.');
    }

    // Divergência entre origem da prestação e endereço do remetente (p. 3)
    if (d.remetente && d.munIni && d.remetente.ibge && d.remetente.ibge !== d.munIni) {
      const mr = munByIbge(d.remetente.ibge), mi = munByIbge(d.munIni);
      pushW('02 · Percurso', 'f-munIni', 'CONF', 'Decisão p. 3', 'Origem diverge do endereço do remetente',
        `Remetente cadastrado em ${mr.nome}/${mr.uf} (${mr.ibge}), início da prestação em ${mi.nome}/${mi.uf} (${mi.ibge}). Confira ambos sem sobrescrever o cadastro.`);
    }

    // G022 / 481: Tomador contribuinte sem IE (nunca preencher ISENTO automaticamente!)
    const tomador = d.tomaTipo === 'toma4' ? d.toma4 : (d.tomaCod === '0' ? d.remetente : d.destinatario);
    const ieToma = String(tomador?.ie || '').trim();
    if (d.indIEToma === '1' && !ieToma) {
      pushB('03 · Pessoas', d.tomaTipo === 'toma4' ? 'f-toma4-ie' : 'f-toma-ie', '481', 'G022', 'Tomador contribuinte sem Inscrição Estadual',
        `O tomador selecionado (${tomador?.nome || d.tomaTipo}) está marcado como contribuinte ICMS (indIEToma=1), mas está sem IE. Informe a IE — o sistema não preenche ISENTO automaticamente.`);
    }

    if (d.tomaTipo === 'toma4' && !d.toma4?.doc) {
      pushB('03 · Pessoas', 'f-toma4-doc', 'XML', 'toma4', 'Dados do tomador Outros incompletos', 'Informe documento, nome e endereço no grupo toma4.');
    }

    // G039 / 527: Chave NF-e duplicada no CT-e normal
    const seen = new Map();
    (d.infNFe || []).forEach((item, idx) => {
      const ch = onlyDigits(item.chave);
      if (!ch) return;
      const chk = validateChave44(ch, '55');
      if (!chk.ok) pushB('04 · Documentos', `f-nfe-${idx}`, 'CHV', 'Modelo 55', `Chave da linha ${idx + 1} inválida`, chk.msg);
      if (seen.has(ch)) {
        const firstIdx = seen.get(ch);
        pushB('04 · Documentos', `f-nfe-${idx}`, '527', 'G039', 'Chave NF-e duplicada no CT-e normal',
          `As linhas ${firstIdx + 1} e ${idx + 1} referenciam a mesma chave (${ch.slice(0, 12)}…). Remova a duplicidade antes de transmitir.`,
          { actionLabel: `Remover linha ${idx + 1}`, actionType: 'remove-nfe', index: idx, dupLines: [firstIdx, idx] });
      } else {
        seen.set(ch, idx);
      }
    });
    if (d.tpCTe === '0' && (!d.infNFe || !d.infNFe.length)) {
      pushB('04 · Documentos', 'f-add-nfe', 'DOC', 'infDoc', 'Nenhuma NF-e vinculada ao CT-e normal', 'Importe um XML ou adicione ao menos uma chave de 44 dígitos.');
    }

    if (!d.proPred) pushB('05 · Carga', 'f-proPred', 'CRG', 'infCarga', 'Produto predominante obrigatório', 'Informe proPred em infCarga.');
    if (!d.rntrc || onlyDigits(d.rntrc).length !== 8) pushB('05 · Carga', 'f-rntrc', 'RNTRC', 'rodo', 'RNTRC inválido', 'O RNTRC deve conter 8 dígitos.');
  }

  function validateMDFe(d, res) {
    const pushB = (section, fieldId, code, rule, title, msg, extra = {}) => res.blockers.push({ section, fieldId, code, rule, title, msg, origin: `Validação local baseada na ${rule}`, ...extra });

    const perfilExigeCiot = String(d.modal || '1') === '1' && (['1', '3'].includes(String(d.tpEmit)) || (String(d.tpEmit) === '2' && Boolean(d.tpTransp)));
    const allDocsList = (d.descargas || []).flatMap(g => (g.docs || []).map(x => ({ ...x, ibge: g.ibge })));

    // F113 / 684
    if (perfilExigeCiot && !d.infCIOT?.codigo) {
      pushB('05 · Contratos', 'f-ciot', '684', 'F113', 'Falta vincular o CIOT',
        'Modal rodoviário com tpEmit 1 ou 3 (ou tpEmit 2 com tpTransp informado) exige infCIOT. Abra o contrato de frete e selecione o registro confirmado da viagem.',
        { actionLabel: 'Abrir contrato', actionType: 'open-contract' });
    }

    // F55a (301) e F55b (302): mesmo perfil + exatamente 1 DF-e diretamente relacionado
    if (perfilExigeCiot && allDocsList.length === 1) {
      const ncm = onlyDigits(d.prodPred?.ncm);
      if (ncm.length !== 8) {
        pushB('06 · Mercadoria', 'f-ncm', '301', 'F55a', 'NCM predominante obrigatório (1 DF-e)',
          'Com apenas 1 DF-e diretamente relacionado no manifesto, prodPred exige NCM de 8 dígitos (regra F55a, código 301).');
      }
      const hasPag = d.infPag && Number(d.infPag.vContrato || 0) > 0 && d.infPag.resp;
      if (!hasPag) {
        pushB('05 · Contratos', 'f-infPag', '302', 'F55b', 'Grupo infPag obrigatório (1 DF-e)',
          'Com apenas 1 DF-e diretamente relacionado no manifesto, informe o grupo infPag completo (responsável, componentes e valor do contrato) — regra F55b, código 302.');
      }
    }

    // Duplicidade de chaves (interestadual: manifesto inteiro; interna: por município de descarga)
    const interestadual = d.ufIni !== d.ufFim;
    if (interestadual) {
      const seen = new Set();
      allDocsList.forEach((doc, i) => {
        const ch = onlyDigits(doc.chave);
        if (seen.has(ch)) pushB('04 · Documentos', 'f-descargas', 'DUP', 'MDF-e', 'Chave repetida no manifesto interestadual', `A chave ${ch.slice(0, 12)}… aparece mais de uma vez entre as descargas.`);
        seen.add(ch);
      });
    } else {
      (d.descargas || []).forEach(g => {
        const seen = new Set();
        (g.docs || []).forEach(doc => {
          const ch = onlyDigits(doc.chave);
          if (seen.has(ch)) pushB('04 · Documentos', 'f-descargas', 'DUP', 'MDF-e', 'Chave repetida no mesmo município de descarga', `Chave duplicada em ${munByIbge(g.ibge).nome}/${munByIbge(g.ibge).uf}.`);
          seen.add(ch);
        });
      });
    }

    if (!d.descargas || !d.descargas.length || !allDocsList.length) {
      pushB('04 · Documentos', 'f-descargas', 'DOC', 'MDF-e', 'Nenhuma descarga com documentos', 'Selecione o município de descarga e vincule ao menos um CT-e ou NF-e.');
    }
    if (!d.condutores || !d.condutores.length) {
      pushB('03 · Veículos', 'f-condutor', 'CND', 'veicTracao', 'Condutor obrigatório', 'Informe de 1 a 10 condutores com nome e CPF.');
    }
  }

  function validateCIOT(d, res) {
    const pushB = (section, fieldId, code, rule, title, msg) => res.blockers.push({ section, fieldId, code, rule, title, msg, origin: `Validação local baseada na ${rule}` });
    const pushW = (section, fieldId, code, rule, title, msg) => res.warnings.push({ section, fieldId, code, rule, title, msg, origin: `Alerta local (${rule})` });

    if (d.dispensaArt29) {
      if (!d.motivoDispensa) pushB('01 · Enquadramento', 'f-dispensa', 'ART29', 'SUROC 6 art. 29', 'Documente o motivo da dispensa', 'Nunca presuma dispensa por frota própria sem registrar o enquadramento legal.');
      return;
    }

    // Tipo 2 Fracionada exige demais contratantes
    if (String(d.tipoOperacao) === '2' && (!d.demaisContratantes || d.demaisContratantes.length === 0)) {
      pushB('02 · Contrato', 'f-demais', 'FRAC', 'SUROC 6 art. 7º', 'Lista dos demais contratantes obrigatória', 'Na operação fracionada (Tipo 2), informe a lista ContratantesCargaFrac (independente do número de descargas).');
    }

    // Tipo 3 TAC-Agregado: período 10 a 30 dias
    if (String(d.tipoOperacao) === '3' && d.dataInicio && d.dataFim) {
      const days = Math.round((new Date(d.dataFim) - new Date(d.dataInicio)) / DAY);
      if (days < 10 || days > 30) {
        pushB('03 · Frota e viagem', 'f-dataFim', 'AGRG', 'DCS PEF v1.1', 'Período inválido para TAC-Agregado', `O período do TAC-Agregado deve ter entre 10 e 30 dias (atual: ${days} dias).`);
      }
    }

    if (String(d.tipoOperacao) !== '3') {
      if (Number(d.distanciaKm || 0) <= 0) pushB('03 · Frota e viagem', 'f-dist', 'KM', 'DCS PEF v1.1', 'Distância deve ser positiva', 'Informe a distância em km maior que zero.');
      if (onlyDigits(d.ncmCarga).length !== 4) pushB('04 · Carga e preço', 'f-ncm4', 'NCM4', 'DCS PEF v1.1', 'NCM de 4 dígitos obrigatória', 'Use a posição de 4 dígitos da NCM de maior valor comercial.');
    }

    // Piso mínimo ANTT
    const v = veiculoById(d.veiculoId);
    const piso = calcPisoMinimoANTT({
      distanciaKm: d.distanciaKm,
      eixos: v.eixos,
      tipoCarga: d.tipoCarga,
      altoDesempenho: d.altoDesempenho,
      retornoVazio: d.retornoVazio
    });
    if (String(d.tipoOperacao) === '1' && Number(d.valor || 0) < piso.total) {
      pushB('04 · Carga e preço', 'f-valor-ciot', 'PISO', 'ANTT Piso Mínimo', 'Frete abaixo do piso mínimo vigente',
        `Valor informado (${fmtBRL(d.valor)}) está abaixo do piso estimado (${fmtBRL(piso.total)} para ${d.distanciaKm} km · ${v.eixos} eixos).`);
    }

    // Pagamento: Pix exige identificador; A prazo exige parcelas; À vista retira parcelas
    if (d.meioPagamento === 'PIX' && (!String(d.pixChave || '').trim() || !String(d.pixId || '').trim())) {
      pushB('05 · Pagamento', 'f-pixId', 'PIX', 'DCS PEF v1.1', 'Pix exige chave e identificador',
        'No pagamento via Pix, informe tanto a chave quanto o identificador da transação exigido no DCS.');
    }
    if (d.meioPagamento === 'TED' && (!d.banco || !d.agencia || !d.conta)) {
      pushB('05 · Pagamento', 'f-banco', 'TED', 'InfPagamento', 'Dados bancários incompletos', 'Informe banco, agência e conta para pagamento via TED.');
    }
    if (String(d.indPag) === '1') {
      if (!d.parcelas || !d.parcelas.length) {
        pushB('05 · Pagamento', 'f-parcelas', 'PRZ', 'InfPagamento', 'Parcelas obrigatórias a prazo', 'Informe ao menos uma parcela com número, vencimento e valor.');
      } else {
        d.parcelas.forEach((p, idx) => {
          if (!p.venc || Number(p.valor || 0) <= 0) {
            pushB('05 · Pagamento', 'f-parcelas', 'PRZ', 'InfPagamento', `Parcela ${idx + 1} incompleta`, 'Preencha vencimento e valor maior que zero.');
          }
        });
      }
    } else if (d.parcelas && d.parcelas.length > 0) {
      pushW('05 · Pagamento', 'f-indPag', 'AVST', 'InfPagamento', 'Parcelas omitidas automaticamente no envio à vista',
        'O pagamento está marcado à vista (indPag=0). As parcelas em tela serão removidas do payload JSON enviado à ANTT.');
    }
  }

  function validateNFSe(d, res) {
    const pushB = (section, fieldId, code, rule, title, msg) => res.blockers.push({ section, fieldId, code, rule, title, msg, origin: `Validação local baseada na ${rule}` });

    // Perfil municipal não configurado -> permite salvar, bloqueia envio (p. 10)
    const perfil = PERFIS_MUNICIPAIS[String(d.cLocPrestacao || '')];
    if (!perfil || !perfil.configurado) {
      pushB('01 · Emissão', 'f-cLocPrest', 'CFG', 'Segurança p. 10', 'Perfil municipal não configurado',
        'Você pode salvar o rascunho normalmente, mas o envio está bloqueado até configurar o município e a versão habilitada.');
    }

    // nDPS: até 15 dígitos, sem zero inicial
    const nDPS = String(d.nDPS || '').trim();
    if (!/^[1-9]\d{0,14}$/.test(nDPS)) {
      pushB('01 · Emissão', 'f-nDPS', 'DPS', 'DPS v1.02', 'nDPS inválido', 'nDPS admite até 15 dígitos e não pode começar com zero.');
    }

    // E0910 / E0908: indDest alternado
    if (String(d.indDest) === '1' && (!d.destinatario || !d.destinatario.doc || !d.destinatario.nome)) {
      pushB('02 · Pessoas', 'f-dest-dps', 'E0910', 'Anexo I · E0910', 'Destinatário obrigatório quando indDest = 1',
        'Você indicou indDest = 1. Informe os dados do destinatário ou altere indDest para 0 (com confirmação de descarte).');
    }
    if (String(d.indDest) === '0' && d.destinatario && (d.destinatario.doc || d.destinatario.nome)) {
      pushB('02 · Pessoas', 'f-dest-dps', 'E0908', 'Anexo I · E0908', 'Grupo dest deve ser omitido quando indDest = 0',
        'Com indDest = 0 o grupo dest não pode ser enviado no XML. Remova ou confirme o descarte do destinatário.');
    }

    // E0313 / E0315: MEI e cTribMun 000
    const isMEI = String(d.opSimpNac) === '2';
    const cTribMun = String(d.cTribMun || '').trim();
    if (isMEI && cTribMun !== '') {
      pushB('04 · Serviço', 'f-cTribMun', 'E0313', 'Anexo I · E0313', 'MEI não pode informar cTribMun',
        'Para emitente enquadrado como MEI na competência (opSimpNac=2), o campo cTribMun é vedado e deve ficar vazio.');
    } else if (!isMEI && cTribMun !== '') {
      if (cTribMun === '000') {
        pushB('04 · Serviço', 'f-cTribMun', 'E0315', 'Anexo I · E0315', 'Código municipal 000 rejeitado',
          'O código cTribMun "000" é inválido segundo a regra E0315.');
      } else if (perfil && perfil.configurado && !perfil.cTribMunValidos.includes(cTribMun)) {
        pushB('04 · Serviço', 'f-cTribMun', 'MUN', 'Perfil Municipal', `cTribMun ${cTribMun} não habilitado em ${perfil.municipio}`,
          `Códigos válidos neste perfil: ${perfil.cTribMunValidos.join(', ')}.`);
      }
    }

    if (onlyDigits(d.cTribNac).length !== 6) pushB('04 · Serviço', 'f-cTribNac', 'CTN', 'cServ', 'cTribNac deve ter 6 dígitos', 'Informe o código de tributação nacional com 6 dígitos.');
    if (Number(d.vServ || 0) <= 0) pushB('05 · Valores', 'f-vServ', 'VAL', 'vServPrest', 'Valor do serviço deve ser maior que zero', 'Informe vServ positivo.');
  }

  function validateNFe(d, res) {
    const pushB = (section, fieldId, code, rule, title, msg) => res.blockers.push({ section, fieldId, code, rule, title, msg, origin: `Validação local baseada na ${rule}` });
    const pushW = (section, fieldId, code, rule, title, msg) => res.warnings.push({ section, fieldId, code, rule, title, msg, origin: `Alerta local (${rule})` });

    const itens = d.itens || [];
    if (!itens.length) pushB('03 · Produtos', 'f-add-item', 'IT', 'MOC 7.0', 'Nenhum item informado', 'Adicione de 1 a 990 itens na nota.');
    if (itens.length > 990) {
      pushB('03 · Produtos', 'f-add-item', 'LIM', 'MOC 7.0 · 990 itens', 'Limite máximo de 990 itens excedido',
        `Esta NF-e possui ${itens.length} itens. Bloqueio no 991º item — revise o faturamento manualmente; o sistema nunca fraciona notas silenciosamente.`);
    }

    itens.forEach((it, idx) => {
      if (onlyDigits(it.ncm).length !== 8) {
        pushB('03 · Produtos', `f-item-ncm-${idx}`, 'NCM', 'PL 010i', `Item ${idx + 1}: NCM inválida`, 'Mercadoria comum exige NCM com 8 dígitos.');
      }
    });

    // Precisão & divergência declarado vs recalculado (p. 11)
    const vProdCalc = +itens.reduce((s, it) => s + Number(it.qCom || 0) * Number(it.vUnCom || 0), 0).toFixed(2);
    const vDescCalc = +Number(d.desconto || 0).toFixed(2);
    const vFreteCalc = +Number(d.frete || 0).toFixed(2);
    const vSegCalc = +Number(d.seguro || 0).toFixed(2);
    const vNFCalc = +(vProdCalc + vFreteCalc + vSegCalc + Number(d.outras || 0) - vDescCalc).toFixed(2);
    const vDecl = Number(d.valorDeclarado ?? vNFCalc);
    if (Math.abs(vDecl - vNFCalc) > 0.005) {
      pushW('06 · Financeiro', 'f-vDecl', 'TOT', 'Revisão final p. 11', 'Divergência entre total declarado e recalculado',
        `Total declarado: ${fmtBRL(vDecl)} · Recalculado: ${fmtBRL(vNFCalc)} (diferença de ${fmtBRL(vDecl - vNFCalc)}). Confira os itens.`);
    }

    // Rateio de desconto
    const sumDescItens = +itens.reduce((s, it) => s + Number(it.desconto || 0), 0).toFixed(2);
    if (vDescCalc > 0 && Math.abs(sumDescItens - vDescCalc) > 0.005) {
      pushW('05 · Transporte', 'f-rateio', 'RAT', 'Rateio p. 11', 'Rateio de desconto pendente',
        `Desconto do cabeçalho (${fmtBRL(vDescCalc)}) difere da soma nos itens (${fmtBRL(sumDescItens)}). Clique em "Recalcular rateio exato".`);
    }

    // CNPJ alfanumérico / padrão
    if (d.destinatario?.doc && !validateCNPJ(d.destinatario.doc) && !validateCPF(d.destinatario.doc)) {
      pushB('02 · Pessoas', 'f-dest-doc', 'DOC', 'Receita Federal', 'Documento do destinatário inválido', 'Verifique os dígitos verificadores do CPF ou CNPJ (numérico ou alfanumérico).');
    }
  }

  function validateDoc(doc) {
    const res = { blockers: [], warnings: [], rejections: [], status: doc?.status || 'rascunho' };
    if (!doc) return res;
    if (doc.rejeicaoAutorizador) {
      res.rejections.push({
        section: 'Retorno oficial',
        code: doc.rejeicaoAutorizador.code,
        rule: doc.rejeicaoAutorizador.rule,
        title: `Rejeição do autorizador · ${doc.rejeicaoAutorizador.code}`,
        msg: doc.rejeicaoAutorizador.msg,
        origin: 'Resposta oficial do autorizador (simulada)'
      });
    }
    if (doc.type === 'cte') validateCTe(doc, res);
    else if (doc.type === 'mdfe') validateMDFe(doc, res);
    else if (doc.type === 'ciot') validateCIOT(doc, res);
    else if (doc.type === 'nfse') validateNFSe(doc, res);
    else if (doc.type === 'nfe') validateNFe(doc, res);
    return res;
  }

  /* Gerador de XML / JSON (com omissão real de parcelas à vista no CIOT e dest quando indDest=0 na DPS) */
  function buildPayload(d) {
    const fil = d.emitente || getFilial();
    const amb = d.ambiente === 'producao' ? '1' : '2';
    const dhEmi = (d.emissao instanceof Date ? d.emissao : new Date(d.emissao || TODAY)).toISOString().slice(0, 19) + '-03:00';

    if (d.type === 'ciot') {
      const payload = {
        schema: 'DCS-PEF-v1.1',
        ambiente: d.ambiente,
        tipoOperacao: Number(d.tipoOperacao),
        dispensaArt29: Boolean(d.dispensaArt29),
        contratante: { cnpj: fil.cnpj, rntrc: fil.rntrc },
        contratado: { nome: d.contratado?.nome, cpfCnpj: d.contratado?.doc, rntrc: d.contratado?.rntrc || d.motorista?.rntrc },
        ...(String(d.tipoOperacao) === '2' ? { ContratantesCargaFrac: (d.demaisContratantes || []).map(c => ({ nome: c.nome, doc: c.doc })) } : {}),
        RNTRCVeiculo: { placa: veiculoById(d.veiculoId).placa, eixos: veiculoById(d.veiculoId).eixos, rntrc: veiculoById(d.veiculoId).rntrc },
        viagem: { origemIBGE: d.origem, destinoIBGE: d.destino, distanciaKm: Number(d.distanciaKm || 0), dataInicio: d.dataInicio, dataFim: d.dataFim },
        carga: { ncm4: d.ncmCarga, tipoCarga: d.tipoCarga, pesoKg: Number(d.pesoKg || 0), altoDesempenho: Boolean(d.altoDesempenho), retornoVazio: Boolean(d.retornoVazio) },
        valores: { frete: Number(d.valor || 0), pedagio: Number(d.pedagio || 0), adiantamento: Number(d.adiantamento || 0) },
        InfPagamento: {
          meio: d.meioPagamento,
          titular: d.titularCredito,
          indPag: Number(d.indPag),
          ...(d.meioPagamento === 'PIX' ? { chavePix: d.pixChave, identificadorPix: d.pixId } : {}),
          ...(d.meioPagamento === 'TED' ? { banco: d.banco, agencia: d.agencia, conta: d.conta } : {}),
          // Caso 08: à vista retira as parcelas do envio
          ...(String(d.indPag) === '1' ? { parcelas: d.parcelas || [] } : {})
        }
      };
      return { lang: 'json', filename: `ciot-${d.codigo || 'rascunho'}.json`, text: JSON.stringify(payload, null, 2) };
    }

    if (d.type === 'nfse') {
      const destXml = (String(d.indDest) === '1' && d.destinatario)
        ? `\n      <dest><CNPJ>${esc(d.destinatario.doc)}</CNPJ><xNome>${esc(d.destinatario.nome)}</xNome></dest>`
        : '';
      const cTribMunXml = (String(d.opSimpNac) !== '2' && d.cTribMun)
        ? `<cTribMun>${esc(d.cTribMun)}</cTribMun>`
        : '';
      const text = `<?xml version="1.0" encoding="UTF-8"?>
<DPS versao="1.02" xmlns="http://www.sped.fazenda.gov.br/nfse">
  <infDPS Id="DPS${esc(d.cLocEmi || fil.ibge)}${onlyDigits(fil.cnpj)}${pad(d.serie || 1, 5)}${pad(d.nDPS || d.numero, 15)}">
    <tpAmb>${amb}</tpAmb>
    <dhEmi>${dhEmi}</dhEmi>
    <verAplic>GerenteMax-1.0</verAplic>
    <serie>${d.serie || 1}</serie>
    <nDPS>${esc(d.nDPS || d.numero)}</nDPS>
    <dCompet>${esc(d.dCompet || toISO(TODAY))}</dCompet>
    <tpEmit>${d.tpEmit || '1'}</tpEmit>
    <cLocEmi>${esc(d.cLocEmi || fil.ibge)}</cLocEmi>
    <prest>
      <CNPJ>${onlyDigits(fil.cnpj)}</CNPJ>
      <regTrib><opSimpNac>${d.opSimpNac || '1'}</opSimpNac><regEspTrib>${d.regEspTrib || '0'}</regEspTrib></regTrib>
    </prest>
    <toma><CNPJ>${onlyDigits(d.tomador?.doc || '')}</CNPJ><xNome>${esc(d.tomador?.nome || '')}</xNome></toma>${destXml}
    <serv>
      <locPrest><cLocPrestacao>${esc(d.cLocPrestacao || fil.ibge)}</cLocPrestacao></locPrest>
      <cServ><cTribNac>${esc(d.cTribNac)}</cTribNac>${cTribMunXml}<cNBS>${esc(d.cNBS || '')}</cNBS><xDescServ>${esc(d.xDescServ)}</xDescServ></cServ>
    </serv>
    <valores>
      <vServPrest><vServ>${Number(d.vServ || 0).toFixed(2)}</vServ></vServPrest>
      <trib><tribMun><tribISSQN>${d.tribISSQN || '1'}</tribISSQN><tpRetISSQN>${d.tpRetISSQN || '1'}</tpRetISSQN><pAliq>${Number(d.aliq || 0).toFixed(2)}</pAliq></tribMun></trib>
    </valores>
  </infDPS>
</DPS>`;
      return { lang: 'xml', filename: `dps-${d.nDPS || d.numero}.xml`, text };
    }

    if (d.type === 'cte') {
      const mI = munByIbge(d.munIni), mF = munByIbge(d.munFim);
      const tomaXml = d.tomaTipo === 'toma4' && d.toma4
        ? `<toma4><toma>4</toma><CNPJ>${onlyDigits(d.toma4.doc)}</CNPJ><IE>${esc(d.toma4.ie || '')}</IE><xNome>${esc(d.toma4.nome)}</xNome></toma4>`
        : `<toma3><toma>${d.tomaCod || '3'}</toma></toma3>`;
      const docsXml = (d.infNFe || []).map(x => `      <infNFe><chave>${onlyDigits(x.chave)}</chave></infNFe>`).join('\n');
      const text = `<?xml version="1.0" encoding="UTF-8"?>
<CTe xmlns="http://www.portalfiscal.inf.br/cte">
  <infCte versao="4.00" Id="CTe${d.chave}">
    <ide>
      <cUF>${fil.cuf}</cUF><CFOP>${d.cfop}</CFOP><natOp>${esc(d.natOp)}</natOp>
      <mod>57</mod><serie>${d.serie}</serie><nCT>${d.numero}</nCT><dhEmi>${dhEmi}</dhEmi>
      <tpCTe>${d.tpCTe}</tpCTe><tpServ>${d.tpServ}</tpServ><modal>${d.modal || '01'}</modal><tpAmb>${amb}</tpAmb>
      <cMunIni>${mI.ibge}</cMunIni><xMunIni>${esc(mI.nome)}</xMunIni><UFIni>${mI.uf}</UFIni>
      <cMunFim>${mF.ibge}</cMunFim><xMunFim>${esc(mF.nome)}</xMunFim><UFFim>${mF.uf}</UFFim>
      <indIEToma>${d.indIEToma || '1'}</indIEToma>
      ${tomaXml}
    </ide>
    <emit><CNPJ>${onlyDigits(fil.cnpj)}</CNPJ><IE>${onlyDigits(fil.ie)}</IE><xNome>${esc(fil.razao)}</xNome></emit>
    <rem><CNPJ>${onlyDigits(d.remetente?.doc)}</CNPJ><xNome>${esc(d.remetente?.nome)}</xNome></rem>
    <dest><CNPJ>${onlyDigits(d.destinatario?.doc)}</CNPJ><xNome>${esc(d.destinatario?.nome)}</xNome></dest>
    <vPrest>
      <vTPrest>${Number(d.vTPrest || 0).toFixed(2)}</vTPrest>
      <vRec>${Number(d.vRec || 0).toFixed(2)}</vRec>
    </vPrest>
    <infCTeNorm>
      <infCarga><vCarga>${Number(d.vCarga || 0).toFixed(2)}</vCarga><proPred>${esc(d.proPred)}</proPred></infCarga>
      <infDoc>\n${docsXml}\n      </infDoc>
      <infModal versaoModal="4.00"><rodo><RNTRC>${d.rntrc || fil.rntrc}</RNTRC></rodo></infModal>
    </infCTeNorm>
  </infCte>
</CTe>`;
      return { lang: 'xml', filename: `cte-${d.numero}-v4.00.xml`, text };
    }

    if (d.type === 'mdfe') {
      const descXml = (d.descargas || []).map(g => {
        const m = munByIbge(g.ibge);
        const refs = (g.docs || []).map(doc => doc.tipo === 'CTe' ? `        <infCTe><chCTe>${doc.chave}</chCTe></infCTe>` : `        <infNFe><chNFe>${doc.chave}</chNFe></infNFe>`).join('\n');
        return `      <infMunDescarga><cMunDescarga>${m.ibge}</cMunDescarga><xMunDescarga>${esc(m.nome)}</xMunDescarga>\n${refs}\n      </infMunDescarga>`;
      }).join('\n');
      const ciotXml = d.infCIOT?.codigo ? `<infCIOT><CIOT>${d.infCIOT.codigo}</CIOT><CNPJ>${onlyDigits(d.infCIOT.respDoc || fil.cnpj)}</CNPJ></infCIOT>` : '<!-- Sem infCIOT -->';
      const v = veiculoById(d.veiculoId);
      const text = `<?xml version="1.0" encoding="UTF-8"?>
<MDFe xmlns="http://www.portalfiscal.inf.br/mdfe">
  <infMDFe versao="3.00" Id="MDFe${d.chave}">
    <ide>
      <cUF>${fil.cuf}</cUF><tpAmb>${amb}</tpAmb><tpEmit>${d.tpEmit}</tpEmit>${d.tpTransp ? `<tpTransp>${d.tpTransp}</tpTransp>` : ''}
      <mod>58</mod><serie>${d.serie}</serie><nMDF>${d.numero}</nMDF><modal>${d.modal || '1'}</modal>
      <dhEmi>${dhEmi}</dhEmi><UFIni>${d.ufIni}</UFIni><UFFim>${d.ufFim}</UFFim>
    </ide>
    <infModal versaoModal="3.00">
      <rodo>
        <infANTT><RNTRC>${d.rntrc || fil.rntrc}</RNTRC>${ciotXml}</infANTT>
        <veicTracao><placa>${v.placa.replace('-', '')}</placa><tara>${v.tara}</tara><tpRod>${v.tpRod}</tpRod><tpCar>${v.tpCar}</tpCar></veicTracao>
      </rodo>
    </infModal>
    <infDoc>\n${descXml}\n    </infDoc>
    <prodPred><tpCarga>${d.prodPred?.tpCarga || '01'}</tpCarga><xProd>${esc(d.prodPred?.xProd || '')}</xProd>${d.prodPred?.ncm ? `<NCM>${onlyDigits(d.prodPred.ncm)}</NCM>` : ''}</prodPred>
    <tot><qCTe>${d.qtdCte || 0}</qCTe><qNFe>${d.qtdNfe || 0}</qNFe><vCarga>${Number(d.valor || 0).toFixed(2)}</vCarga><cUnid>01</cUnid><qCarga>${Number(d.pesoKg || 0).toFixed(4)}</qCarga></tot>
  </infMDFe>
</MDFe>`;
      return { lang: 'xml', filename: `mdfe-${d.numero}-v3.00.xml`, text };
    }

    // NF-e 55
    const itemsXml = (d.itens || []).slice(0, 12).map((it, i) => `    <det nItem="${i + 1}">
      <prod><cProd>${esc(it.cProd)}</cProd><cEAN>${esc(it.cEAN || 'SEM GTIN')}</cEAN><xProd>${esc(it.xProd)}</xProd><NCM>${onlyDigits(it.ncm)}</NCM><CFOP>${it.cfop || '5102'}</CFOP><uCom>${it.uCom}</uCom><qCom>${Number(it.qCom).toFixed(4)}</qCom><vUnCom>${Number(it.vUnCom).toFixed(4)}</vUnCom><vProd>${(Number(it.qCom) * Number(it.vUnCom)).toFixed(2)}</vProd>${it.desconto ? `<vDesc>${Number(it.desconto).toFixed(2)}</vDesc>` : ''}</prod>
    </det>`).join('\n');
    const trunc = (d.itens || []).length > 12 ? `\n    <!-- ... mais ${(d.itens || []).length - 12} itens omitidos na visualização -->` : '';
    const text = `<?xml version="1.0" encoding="UTF-8"?>
<NFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <infNFe versao="4.00" Id="NFe${d.chave}">
    <ide><cUF>${fil.cuf}</cUF><natOp>${esc(d.natOp)}</natOp><mod>55</mod><serie>${d.serie}</serie><nNF>${d.numero}</nNF><dhEmi>${dhEmi}</dhEmi><tpNF>${d.tpNF}</tpNF><idDest>${d.idDest}</idDest><tpAmb>${amb}</tpAmb></ide>
    <emit><CNPJ>${onlyDigits(fil.cnpj)}</CNPJ><xNome>${esc(fil.razao)}</xNome><IE>${onlyDigits(fil.ie)}</IE><CRT>${fil.crtCod}</CRT></emit>
    <dest><CNPJ>${String(d.destinatario?.doc || '').replace(/[^0-9A-Z]/gi, '')}</CNPJ><xNome>${esc(d.destinatario?.nome || '')}</xNome></dest>
${itemsXml}${trunc}
    <total><ICMSTot><vDesc>${Number(d.desconto || 0).toFixed(2)}</vDesc><vFrete>${Number(d.frete || 0).toFixed(2)}</vFrete><vNF>${Number(d.valor || 0).toFixed(2)}</vNF></ICMSTot></total>
    <transp><modFrete>${d.modFrete || '0'}</modFrete></transp>
    <pag><detPag><tPag>${d.pagamentos?.[0]?.tPag || '15'}</tPag><vPag>${Number(d.valor || 0).toFixed(2)}</vPag></detPag></pag>
  </infNFe>
</NFe>`;
    return { lang: 'xml', filename: `nfe-${d.numero}-v4.00.xml`, text };
  }

  return { validateCPF, validateCNPJ, validateChave44, allocateCents, calcPisoMinimoANTT, validateDoc, buildPayload };
})();
