/* ==========================================================
   GerenteMax · Modelo de dados, cadastros compartilhados e seed
   Baseado integralmente na especificação v1.0 (29 dez 2026)
   ========================================================== */
const $ = (s, ctx = document) => ctx.querySelector(s);
const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const onlyDigits = s => String(s || '').replace(/\D/g, '');
const fmtBRL = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtMoney = v => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtNum = (v, maxD = 2) => Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: maxD });
const fmtCompact = v => {
  const n = Number(v || 0);
  if (Math.abs(n) >= 1e6) return 'R$ ' + (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi';
  if (Math.abs(n) >= 1e3) return 'R$ ' + (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil';
  return fmtBRL(n);
};
const pad = (n, l = 2) => String(n).padStart(l, '0');
const toISO = d => {
  const dt = d instanceof Date ? d : new Date(d);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
};
const fmtDate = d => {
  if (!d) return '—';
  const dt = d instanceof Date ? d : new Date(String(d).length === 10 ? d + 'T12:00:00' : d);
  return `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()}`;
};
const fmtTime = d => {
  const dt = d instanceof Date ? d : new Date(d);
  return `${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
};
const fmtDT = d => `${fmtDate(d)} às ${fmtTime(d)}`;
const initials = name => String(name || 'GM').replace(/[^A-Za-zÀ-ÿ\s]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'GM';
const avatarHue = name => {
  let h = 0;
  for (const c of String(name || 'GM')) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};
const avatar = (name, cls = '') => `<span class="av ${cls}" style="--h:${avatarHue(name)}" aria-hidden="true">${esc(initials(name))}</span>`;
const clone = o => JSON.parse(JSON.stringify(o));

const DAY = 86400000;
const TODAY = new Date('2026-12-29T11:45:00-03:00');
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

/* ---------------- Estado global da aplicação ---------------- */
const App = {
  filialId: 'BA',
  ambiente: 'simulacao', // 'simulacao' | 'producao'
  perfil: 'fiscal',      // 'operador' | 'fiscal' | 'administrador' | 'auditor'
  versaoRegras: '2026.12-v1.0',
  activeRoute: 'viagens',
  onDataChange: null
};

const PERFIS = {
  operador: { id: 'operador', label: 'Operador', desc: 'Prepara rascunhos, viagens e vínculos. Não altera regras.' },
  fiscal: { id: 'fiscal', label: 'Fiscal', desc: 'Revisa tributos, valida, transmite e registra eventos.' },
  administrador: { id: 'administrador', label: 'Administrador', desc: 'Acesso completo a filiais, séries, certificado e perfis.' },
  auditor: { id: 'auditor', label: 'Auditor', desc: 'Somente leitura: consulta XMLs, logs, históricos e relatórios.' }
};

/* ---------------- Filiais & séries isoladas ---------------- */
const FILIAIS = {
  BA: {
    id: 'BA',
    sigla: 'Filial BA',
    razao: 'GerenteMax Logística e Distribuição Ltda',
    fantasia: 'GerenteMax · Filial BA',
    cnpj: '12.345.678/0001-90',
    cnpjDigits: '12345678000190',
    ie: '104.882.910',
    im: '0041892-4',
    rntrc: '45678912',
    crtCod: '3',
    crt: '3 · Regime Normal',
    end: 'Rod. BR-242, km 878 · Distrito Industrial',
    cidade: 'Luís Eduardo Magalhães',
    uf: 'BA',
    ibge: '2919553',
    cep: '47850-000',
    fone: '(77) 3628-4400',
    email: 'fiscal.ba@gerentemax.com.br',
    cuf: '29'
  },
  SP: {
    id: 'SP',
    sigla: 'Filial SP',
    razao: 'GerenteMax Logística e Distribuição Ltda',
    fantasia: 'GerenteMax · Filial SP',
    cnpj: '12.345.678/0002-71',
    cnpjDigits: '12345678000271',
    ie: '244.871.039.110',
    im: '0091234-1',
    rntrc: '45678912',
    crtCod: '3',
    crt: '3 · Regime Normal',
    end: 'Rod. Anhanguera, km 98 · Parque Industrial',
    cidade: 'Campinas',
    uf: 'SP',
    ibge: '3509502',
    cep: '13054-710',
    fone: '(19) 3218-4400',
    email: 'fiscal.sp@gerentemax.com.br',
    cuf: '35'
  }
};

const getFilial = () => FILIAIS[App.filialId] || FILIAIS.BA;

const SERIES = {
  BA: {
    simulacao: { cte: { serie: 2, next: 412 }, mdfe: { serie: 2, next: 109 }, ciot: { serie: 1, next: 25 }, nfse: { serie: 2, next: 88 }, nfe: { serie: 2, next: 1482 } },
    producao:  { cte: { serie: 1, next: 1205 }, mdfe: { serie: 1, next: 344 }, ciot: { serie: 1, next: 901 }, nfse: { serie: 1, next: 512 }, nfe: { serie: 1, next: 4820 } }
  },
  SP: {
    simulacao: { cte: { serie: 2, next: 88 }, mdfe: { serie: 2, next: 31 }, ciot: { serie: 1, next: 14 }, nfse: { serie: 2, next: 19 }, nfe: { serie: 2, next: 304 } },
    producao:  { cte: { serie: 1, next: 8910 }, mdfe: { serie: 1, next: 1204 }, ciot: { serie: 1, next: 3320 }, nfse: { serie: 1, next: 2410 }, nfe: { serie: 1, next: 19240 } }
  }
};

const reserveNextNumber = (type, filialId = App.filialId, amb = App.ambiente) => {
  const s = SERIES[filialId][amb][type];
  const n = s.next;
  s.next += 1;
  return { serie: s.serie, numero: n };
};

const CERT = {
  titular: 'GERENTEMAX LOGISTICA E DISTRIBUICAO LTDA:12345678000190',
  tipo: 'e-CNPJ A1',
  emissora: 'AC Certisign RFB G5',
  validade: '2027-08-18',
  diasRestantes: 232
};

/* ---------------- Definição dos 5 fluxos fiscais ---------------- */
const DOCS = {
  cte: {
    type: 'cte', sigla: 'CT-e', nome: 'Conhecimento de Transporte Eletrônico',
    modelo: 'Modelo 57 · v4.00', aux: 'DACTE', orgao: 'SVRS / SEFAZ', icon: 'truck',
    decisao: 'A transportadora presta serviço de carga intermunicipal ou interestadual?',
    resumo: 'A prestação tem preço, tomador e tributos próprios. O DACTE acompanha o documento autorizado.',
    color: '#18181b'
  },
  mdfe: {
    type: 'mdfe', sigla: 'MDF-e', nome: 'Manifesto Eletrônico de Documentos Fiscais',
    modelo: 'Modelo 58 · v3.00b', aux: 'DAMDFE', orgao: 'SVRS / SEFAZ', icon: 'clipboard',
    decisao: 'Quem responde pelo manifesto da viagem?',
    resumo: 'Definir o emitente, a composição veicular e as descargas. Vincular os documentos cabíveis, gerar o DAMDFE e controlar o encerramento.',
    color: '#27272a'
  },
  ciot: {
    type: 'ciot', sigla: 'CIOT', nome: 'Código Identificador da Operação de Transporte',
    modelo: 'ANTT · DCS PEF v1.1', aux: 'Extrato CIOT', orgao: 'ANTT / IPEF', icon: 'shield',
    decisao: 'Há transporte rodoviário remunerado por conta de terceiros?',
    resumo: 'Identificar quem executa e quem declara. Verificar exceções e obter confirmação antes da partida no fluxo normal.',
    color: '#3f3f46'
  },
  nfse: {
    type: 'nfse', sigla: 'NFS-e', nome: 'Nota Fiscal de Serviço Eletrônica (DPS)',
    modelo: 'Padrão Nacional · DPS v1.02', aux: 'DANFSe', orgao: 'ADN Nacional / Município', icon: 'briefcase',
    decisao: 'O serviço pertence ao campo do ISS, como transporte de natureza municipal?',
    resumo: 'Conferir enquadramento, município e emissor competente. No padrão nacional, a DPS contém os dados de entrada.',
    color: '#52525b'
  },
  nfe: {
    type: 'nfe', sigla: 'NF-e', nome: 'Nota Fiscal Eletrônica de Mercadorias',
    modelo: 'Modelo 55 · MOC 7.0 / PL 010i', aux: 'DANFE', orgao: 'SVRS / SEFAZ', icon: 'fileText',
    decisao: 'Há circulação de mercadoria ou outra operação documentada pelo modelo 55?',
    resumo: 'Partir do pedido, conferir itens e impostos, autorizar a NF-e e disponibilizar XML e DANFE.',
    color: '#09090b'
  }
};

const DOC_ORDER = ['cte', 'mdfe', 'ciot', 'nfse', 'nfe'];

/* ---------------- Estados visíveis (p. 12) ---------------- */
const STATUS = {
  rascunho:            { label: 'Rascunho', tone: 'muted' },
  pendencias:          { label: 'Com pendências', tone: 'warning' },
  pronto:              { label: 'Pronto', tone: 'info' },
  processando:         { label: 'Em processamento', tone: 'info' },
  aguardando_consulta: { label: 'Aguardando consulta', tone: 'warning' },
  rejeitada:           { label: 'Rejeitado', tone: 'danger' },
  autorizada:          { label: 'Autorizado', tone: 'success' },
  encerrado:           { label: 'Encerrado', tone: 'neutral' },
  cancelada:           { label: 'Cancelado', tone: 'muted' }
};

const STATUS_BADGE = (st, type) => {
  const info = STATUS[st] || STATUS.rascunho;
  const lbl = (type === 'ciot' && st === 'autorizada') ? 'Registrado' : info.label;
  return `<span class="status tone-${info.tone}"><i></i>${lbl}</span>`;
};

/* ---------------- Tabelas compartilhadas (IBGE, UFs, Municípios, Pessoas, Frota) ---------------- */
const UF_CUF = { BA: '29', GO: '52', DF: '53', MG: '31', SP: '35', PR: '41', SC: '42', RS: '43', MT: '51', TO: '17', PI: '22' };
const UF_NOMES = {
  BA: 'Bahia', GO: 'Goiás', DF: 'Distrito Federal', MG: 'Minas Gerais', SP: 'São Paulo',
  PR: 'Paraná', SC: 'Santa Catarina', RS: 'Rio Grande do Sul', MT: 'Mato Grosso', TO: 'Tocantins', PI: 'Piauí'
};

const MUNICIPIOS = [
  { ibge: '2919553', nome: 'Luís Eduardo Magalhães', uf: 'BA', cep: '47850-000' },
  { ibge: '2903201', nome: 'Barreiras', uf: 'BA', cep: '47800-000' },
  { ibge: '2927408', nome: 'Salvador', uf: 'BA', cep: '40020-000' },
  { ibge: '2910800', nome: 'Feira de Santana', uf: 'BA', cep: '44001-000' },
  { ibge: '5300108', nome: 'Brasília', uf: 'DF', cep: '70040-010' },
  { ibge: '5208707', nome: 'Goiânia', uf: 'GO', cep: '74000-000' },
  { ibge: '5218805', nome: 'Rio Verde', uf: 'GO', cep: '75901-000' },
  { ibge: '3509502', nome: 'Campinas', uf: 'SP', cep: '13054-710' },
  { ibge: '3550308', nome: 'São Paulo', uf: 'SP', cep: '01001-000' },
  { ibge: '3548500', nome: 'Santos', uf: 'SP', cep: '11010-000' },
  { ibge: '3170206', nome: 'Uberlândia', uf: 'MG', cep: '38400-000' },
  { ibge: '4118204', nome: 'Paranaguá', uf: 'PR', cep: '83203-000' },
  { ibge: '1721000', nome: 'Palmas', uf: 'TO', cep: '77001-000' },
  { ibge: '2999999', nome: 'Município Sem Perfil (Demo)', uf: 'BA', cep: '47999-000' }
];
const munByIbge = ibge => MUNICIPIOS.find(m => m.ibge === String(ibge)) || MUNICIPIOS[0];

/* Perfis municipais NFS-e (p. 10 regra de segurança funcional) */
const PERFIS_MUNICIPAIS = {
  '2919553': {
    configurado: true,
    versao: '1.02',
    municipio: 'Luís Eduardo Magalhães/BA',
    aliqMin: 2,
    aliqMax: 5,
    cTribMunValidos: ['101', '102', '205', '301']
  },
  '2903201': {
    configurado: true,
    versao: '1.02',
    municipio: 'Barreiras/BA',
    aliqMin: 2,
    aliqMax: 5,
    cTribMunValidos: ['101', '104', '201']
  },
  '3509502': {
    configurado: true,
    versao: '1.02',
    municipio: 'Campinas/SP',
    aliqMin: 2,
    aliqMax: 5,
    cTribMunValidos: ['101', '102', '205', '410']
  },
  '2999999': {
    configurado: false,
    versao: null,
    municipio: 'Município Sem Perfil (Demo)/BA',
    aliqMin: null,
    aliqMax: null,
    cTribMunValidos: []
  }
};

/* Pessoas (clientes, fornecedores, remetentes, destinatários, transportadores) */
const PESSOAS = [
  { id: 'p1', nome: 'Casa Agro Oeste Comércio Ltda', doc: '14.228.910/0001-44', tipo: 'PJ', ie: '098.412.770', indIE: '1', end: 'Av. Salvador, 1420 · Centro', cidade: 'Luís Eduardo Magalhães', uf: 'BA', ibge: '2919553', cep: '47850-000', fone: '(77) 3628-1120', email: 'fiscal@casaagrooeste.com.br' },
  { id: 'p2', nome: 'Fazenda & Grãos São Jorge Ltda', doc: '27.603.419/0001-82', tipo: 'PJ', ie: '112.904.331', indIE: '1', end: 'Rod. BR-135, km 14 · Distrito Ind.', cidade: 'Barreiras', uf: 'BA', ibge: '2903201', cep: '47800-000', fone: '(77) 3611-8840', email: 'nfe@graossaojorge.com.br' },
  { id: 'p3', nome: 'Cooperativa Cerrado Bahia', doc: '33.190.455/0001-19', tipo: 'PJ', ie: '', indIE: '1', end: 'Rua Rui Barbosa, 550 · Barreirinhas', cidade: 'Barreiras', uf: 'BA', ibge: '2903201', cep: '47805-100', fone: '(77) 3612-2090', email: 'compras@cerradobahia.coop.br' },
  { id: 'p4', nome: 'Supermercados Planalto Central S.A.', doc: '08.774.212/0001-56', tipo: 'PJ', ie: '07.441.982/001-15', indIE: '1', end: 'SIA Trecho 3, Lote 410', cidade: 'Brasília', uf: 'DF', ibge: '5300108', cep: '71200-030', fone: '(61) 3361-4400', email: 'recebimento@planaltocentral.com.br' },
  { id: 'p5', nome: 'Distribuidora Aurora Alimentos Ltda', doc: '41.882.104/0001-73', tipo: 'PJ', ie: '244.118.902.114', indIE: '1', end: 'Av. das Indústrias, 890', cidade: 'Campinas', uf: 'SP', ibge: '3509502', cep: '13054-710', fone: '(19) 3241-9900', email: 'fiscal@auroraalimentos.com.br' },
  { id: 'p6', nome: 'Terminal Graneleiro de Santos S.A.', doc: '12.ABC.345/01DE-35', tipo: 'PJ_ALFA', ie: '633.219.880.118', indIE: '1', end: 'Av. Portuária, 102 · Alemoa', cidade: 'Santos', uf: 'SP', ibge: '3548500', cep: '11095-000', fone: '(13) 3201-7700', email: 'doc@terminalsantos.com.br' },
  { id: 'p7', nome: 'Marcos Vinícius Oliveira (TAC)', doc: '384.912.605-40', tipo: 'PF', ie: '', indIE: '9', rntrc: '51908234', end: 'Rua Sergipe, 218 · Jardim Paraíso', cidade: 'Luís Eduardo Magalhães', uf: 'BA', ibge: '2919553', cep: '47852-110', fone: '(77) 99912-3304', email: 'marcos.tac@freteoeste.com.br' },
  { id: 'p8', nome: 'Carlos Eduardo Santana (TAC)', doc: '529.982.247-25', tipo: 'PF', ie: '', indIE: '9', rntrc: '60447198', end: 'Av. JK, 440 · Vila Brasil', cidade: 'Barreiras', uf: 'BA', ibge: '2903201', cep: '47807-020', fone: '(77) 99814-5520', email: 'carlos.santana@rodoviario.com.br' },
  { id: 'p9', nome: 'Prefeitura / Obra Centro Oeste Ltda', doc: '19.442.810/0001-33', tipo: 'PJ', ie: '', indIE: '9', end: 'Rua Mato Grosso, 810', cidade: 'Luís Eduardo Magalhães', uf: 'BA', ibge: '2919553', cep: '47850-050', fone: '(77) 3628-9000', email: 'contratos@obracentrooeste.com.br' }
];
const pessoaById = id => PESSOAS.find(p => p.id === id) || PESSOAS[0];

const VEICULOS = [
  { id: 'v1', placa: 'PLU-8D13', renavam: '01184492031', uf: 'BA', tipo: 'Cavalo Mecânico 6×2', tara: 8900, capKg: 35000, capM3: 90, eixos: 6, tpRod: '03', tpCar: '03', proprietario: 'próprio', rntrc: '45678912' },
  { id: 'v2', placa: 'GMAX-4B21', renavam: '01290488122', uf: 'BA', tipo: 'Toco 4×2 · Carga Própria', tara: 5400, capKg: 14000, capM3: 48, eixos: 2, tpRod: '01', tpCar: '02', proprietario: 'próprio', rntrc: '45678912' },
  { id: 'v3', placa: 'RDT-9E44', renavam: '01355829104', uf: 'BA', tipo: 'Bitrem 7 eixos (TAC)', tara: 18500, capKg: 57000, capM3: 112, eixos: 7, tpRod: '03', tpCar: '03', proprietario: 'terceiro', rntrc: '51908234' },
  { id: 'v4', placa: 'SPK-2A90', renavam: '01092238411', uf: 'SP', tipo: 'Carreta Sider 5 eixos', tara: 14200, capKg: 41000, capM3: 98, eixos: 5, tpRod: '03', tpCar: '02', proprietario: 'próprio', rntrc: '45678912' }
];
const veiculoById = id => VEICULOS.find(v => v.id === id) || VEICULOS[0];

const MOTORISTAS = [
  { id: 'm1', nome: 'Marcos Vinícius Oliveira', cpf: '384.912.605-40', cnh: '04918273645', rntrc: '51908234' },
  { id: 'm2', nome: 'Carlos Eduardo Santana', cpf: '529.982.247-25', cnh: '06612938471', rntrc: '60447198' },
  { id: 'm3', nome: 'Roberto Almeida Costa', cpf: '111.444.777-35', cnh: '08123491823', rntrc: '45678912' }
];
const motoristaById = id => MOTORISTAS.find(m => m.id === id) || MOTORISTAS[0];

const PRODUTOS_REF = [
  { cProd: 'SEM-001', cEAN: 'SEM GTIN', xProd: 'Semente de soja certificada TMG 7062', ncm: '12011000', cfop: '5102', uCom: 'SC', vUnCom: 240.00, orig: '0', cst: '00' },
  { cProd: 'FER-014', cEAN: '7891000100103', xProd: 'Fertilizante NPK 04-14-08 · saco 50 kg', ncm: '31052000', cfop: '5102', uCom: 'SC', vUnCom: 185.00, orig: '0', cst: '00' },
  { cProd: 'DEF-008', cEAN: 'SEM GTIN', xProd: 'Defensivo agrícola seletivo · galão 20L', ncm: '38089329', cfop: '5102', uCom: 'GL', vUnCom: 420.00, orig: '0', cst: '20' },
  { cProd: 'EMB-022', cEAN: 'SEM GTIN', xProd: 'Embalagem big bag 1000 kg reforçada', ncm: '63053200', cfop: '5102', uCom: 'UN', vUnCom: 19.90, orig: '0', cst: '00' },
  { cProd: 'LUB-009', cEAN: '7891000991234', xProd: 'Óleo diesel S10 / aditivo agrícola', ncm: '27101921', cfop: '5405', uCom: 'L', vUnCom: 6.45, orig: '0', cst: '60' }
];

const SERVICOS_NFSE = [
  { cTribNac: '160201', desc: 'Outros serviços de transporte de natureza municipal', cNBS: '105011100', cTribMun: '101', aliq: 3 },
  { cTribNac: '160101', desc: 'Serviços de transporte coletivo municipal rodoviário', cNBS: '105011200', cTribMun: '102', aliq: 2.5 },
  { cTribNac: '110401', desc: 'Armazenamento, depósito, carga e descarga de bens', cNBS: '106012000', cTribMun: '205', aliq: 4 }
];

/* ---------------- Geração determinística de chaves válidas ---------------- */
function mod11DV(digits43) {
  let w = 2, s = 0;
  for (let i = digits43.length - 1; i >= 0; i--) {
    s += Number(digits43[i] || 0) * w;
    w = w === 9 ? 2 : w + 1;
  }
  const r = s % 11;
  return (r === 0 || r === 1) ? 0 : 11 - r;
}

function makeChave(filial, mod, serie, numero, dStr = '2612') {
  const cUF = filial.cuf || '29';
  const cnpj = onlyDigits(filial.cnpj).padStart(14, '0').slice(0, 14);
  const s = pad(serie, 3);
  const n = pad(numero, 9);
  const cNF = pad((numero * 7919 + 123456) % 99999999, 8);
  const b43 = `${cUF}${dStr}${cnpj}${pad(mod, 2)}${s}${n}1${cNF}`.slice(0, 43);
  return b43 + String(mod11DV(b43));
}

function makeChaveNFSe(filial, numero) {
  const base = `${filial.ibge}22${onlyDigits(filial.cnpj).padStart(14, '0')}0000${pad(numero, 13)}${pad((numero * 3571) % 9999999999, 10)}`;
  return base.padEnd(50, '0').slice(0, 50);
}

const fmtChave = ch => {
  const s = String(ch || '').replace(/\s/g, '');
  return s.replace(/(.{4})(?=.)/g, '$1 ');
};

/* ---------------- Pedidos / Oportunidades CRM (p. 2) ---------------- */
const OPORTUNIDADES = [
  {
    id: 'OP-2041',
    filialId: 'BA',
    clienteId: 'p2',
    vendedor: 'Ana Beatriz',
    titulo: 'Safra 26/27 · Insumos Fazenda São Jorge',
    status: 'aberta',
    data: '2026-12-28',
    itens: [
      { cProd: 'SEM-001', xProd: 'Semente de soja certificada TMG 7062', ncm: '12011000', uCom: 'SC', vUnCom: 240.00, qtdTotal: 100, qtdFaturada: 40 },
      { cProd: 'FER-014', xProd: 'Fertilizante NPK 04-14-08 · saco 50 kg', ncm: '31052000', uCom: 'SC', vUnCom: 185.00, qtdTotal: 120, qtdFaturada: 0 },
      { cProd: 'EMB-022', xProd: 'Embalagem big bag 1000 kg reforçada', ncm: '63053200', uCom: 'UN', vUnCom: 19.90, qtdTotal: 50, qtdFaturada: 10 }
    ]
  },
  {
    id: 'OP-2042',
    filialId: 'BA',
    clienteId: 'p3',
    vendedor: 'Lucas Menezes',
    titulo: 'Entrega Cooperativa Cerrado · Barreiras',
    status: 'aberta',
    data: '2026-12-29',
    itens: [
      { cProd: 'DEF-008', xProd: 'Defensivo agrícola seletivo · galão 20L', ncm: '38089329', uCom: 'GL', vUnCom: 420.00, qtdTotal: 30, qtdFaturada: 0 },
      { cProd: 'EMB-022', xProd: 'Embalagem big bag 1000 kg reforçada', ncm: '63053200', uCom: 'UN', vUnCom: 19.90, qtdTotal: 100, qtdFaturada: 0 }
    ]
  },
  {
    id: 'OP-2043',
    filialId: 'SP',
    clienteId: 'p5',
    vendedor: 'Mariana Souza',
    titulo: 'Reposição Embalagens · Aurora Campinas',
    status: 'aberta',
    data: '2026-12-27',
    itens: [
      { cProd: 'EMB-022', xProd: 'Embalagem big bag 1000 kg reforçada', ncm: '63053200', uCom: 'UN', vUnCom: 19.90, qtdTotal: 400, qtdFaturada: 150 }
    ]
  }
];

/* ---------------- Banco em memória (NF-e, CT-e, MDF-e, CIOT, NFS-e) ---------------- */
const DB = { nfe: [], nfse: [], cte: [], mdfe: [], ciot: [] };
const TRIPS = [];

function seedDatabase() {
  DB.nfe = []; DB.nfse = []; DB.cte = []; DB.mdfe = []; DB.ciot = [];
  TRIPS.length = 0;

  const ba = FILIAIS.BA, sp = FILIAIS.SP;
  const nfeBAKeys = [];

  // 5 NF-e da Viagem V-024 (Luís Eduardo Magalhães -> Barreiras, total R$ 48.000,00 / 1.250 kg)
  const v24Items = [
    { num: 1477, val: 9600, desc: 'Semente de soja certificada TMG 7062', qtd: 40, vUn: 240, ncm: '12011000', uCom: 'SC', peso: 250 },
    { num: 1478, val: 9250, desc: 'Fertilizante NPK 04-14-08 · saco 50 kg', qtd: 50, vUn: 185, ncm: '31052000', uCom: 'SC', peso: 250 },
    { num: 1479, val: 10500, desc: 'Defensivo agrícola seletivo · galão 20L', qtd: 25, vUn: 420, ncm: '38089329', uCom: 'GL', peso: 250 },
    { num: 1480, val: 9600, desc: 'Semente de soja certificada TMG 7062', qtd: 40, vUn: 240, ncm: '12011000', uCom: 'SC', peso: 250 },
    { num: 1481, val: 9050, desc: 'Lote misto defensivo + big bags', qtd: 20, vUn: 452.50, ncm: '38089329', uCom: 'KT', peso: 250 }
  ];
  v24Items.forEach((x, idx) => {
    const ch = makeChave(ba, 55, 2, x.num);
    nfeBAKeys.push(ch);
    DB.nfe.push({
      id: `nfe-ba-sim-${x.num}`,
      type: 'nfe',
      filialId: 'BA',
      ambiente: 'simulacao',
      viagemId: 'V-024',
      oportunidadeId: 'OP-2041',
      serie: 2,
      numero: x.num,
      chave: ch,
      protocolo: `22926000014${pad(x.num % 100, 2)}`,
      emissao: new Date(`2026-12-29T08:${pad(10 + idx * 7)}:00-03:00`),
      status: 'autorizada',
      versao: 2,
      natOp: 'Venda de produção do estabelecimento',
      tpNF: '1',
      idDest: '1',
      indFinal: '0',
      indPres: '2',
      emitente: clone(ba),
      destinatario: clone(pessoaById('p2')),
      modFrete: '1',
      desconto: 0,
      frete: 0,
      seguro: 0,
      outras: 0,
      itens: [{
        nItem: 1, cProd: `PRO-${idx + 1}`, cEAN: 'SEM GTIN', xProd: x.desc,
        ncm: x.ncm, cfop: '5102', uCom: x.uCom, qCom: x.qtd, vUnCom: x.vUn,
        vProd: x.val, desconto: 0, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: x.peso,
        prov: { xProd: 'importado', qCom: 'importado', vUnCom: 'importado', cst: 'calculado' }
      }],
      pagamentos: [{ tPag: '15', vPag: x.val, label: 'Boleto bancário' }],
      valor: x.val,
      valorDeclarado: x.val,
      pesoKg: x.peso,
      infCpl: 'Mercadoria vinculada à Viagem V-024 · Ambiente de simulação.',
      timeline: [
        { t: new Date(`2026-12-29T08:${pad(8 + idx * 7)}:00-03:00`), title: 'Rascunho criado a partir do CRM OP-2041', desc: 'Dados comerciais importados.', tone: 'neutral' },
        { t: new Date(`2026-12-29T08:${pad(10 + idx * 7)}:00-03:00`), title: 'Autorizado na simulação SVRS', desc: `Protocolo 22926000014${pad(x.num % 100, 2)}`, tone: 'success' }
      ],
      events: [],
      origem: 'CRM OP-2041'
    });
  });

  // 1 NF-e adicional de demonstração com rateio de R$ 1,00 em 3 itens (p. 11 & Caso 12)
  const nfeRateioChave = makeChave(ba, 55, 2, 1482);
  DB.nfe.push({
    id: 'nfe-ba-sim-1482',
    type: 'nfe', filialId: 'BA', ambiente: 'simulacao', viagemId: 'V-025',
    serie: 2, numero: 1482, chave: nfeRateioChave, protocolo: null,
    emissao: new Date('2026-12-29T09:15:00-03:00'),
    status: 'rascunho', versao: 1,
    natOp: 'Venda de mercadoria em operação interna', tpNF: '1', idDest: '1', indFinal: '1', indPres: '1',
    emitente: clone(ba), destinatario: clone(pessoaById('p3')), modFrete: '0',
    desconto: 1.00, frete: 0, seguro: 0, outras: 0,
    itens: [
      { nItem: 1, cProd: 'EMB-022A', cEAN: 'SEM GTIN', xProd: 'Big bag 1000 kg — Lote A', ncm: '63053200', cfop: '5102', uCom: 'UN', qCom: 10, vUnCom: 20.00, vProd: 200, desconto: 0.33, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: 100 },
      { nItem: 2, cProd: 'EMB-022B', cEAN: 'SEM GTIN', xProd: 'Big bag 1000 kg — Lote B', ncm: '63053200', cfop: '5102', uCom: 'UN', qCom: 10, vUnCom: 20.00, vProd: 200, desconto: 0.33, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: 100 },
      { nItem: 3, cProd: 'EMB-022C', cEAN: 'SEM GTIN', xProd: 'Big bag 1000 kg — Lote C', ncm: '63053200', cfop: '5102', uCom: 'UN', qCom: 10, vUnCom: 20.00, vProd: 200, desconto: 0.34, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: 100 }
    ],
    pagamentos: [{ tPag: '17', vPag: 599.00, label: 'PIX' }],
    valor: 599.00, valorDeclarado: 599.00, pesoKg: 300,
    infCpl: 'Rascunho demonstrando rateio exato de R$ 1,00 (0,33 / 0,33 / 0,34).',
    timeline: [{ t: new Date('2026-12-29T09:15:00-03:00'), title: 'Rascunho salvo v1', desc: 'Desconto rateado em centavos.', tone: 'neutral' }],
    events: []
  });

  // NF-e Produção BA e Produção SP (para isolamento Filial/Ambiente — Caso 14)
  DB.nfe.push({
    id: 'nfe-ba-prod-4819', type: 'nfe', filialId: 'BA', ambiente: 'producao',
    serie: 1, numero: 4819, chave: makeChave(ba, 55, 1, 4819), protocolo: '129260048190012',
    emissao: new Date('2026-12-28T16:40:00-03:00'), status: 'autorizada', versao: 3,
    natOp: 'Venda de produção do estabelecimento', tpNF: '1', idDest: '1', indFinal: '0', indPres: '1',
    emitente: clone(ba), destinatario: clone(pessoaById('p2')), modFrete: '0',
    desconto: 0, frete: 450, seguro: 0, outras: 0,
    itens: [{ nItem: 1, cProd: 'SEM-001', cEAN: 'SEM GTIN', xProd: 'Semente de soja certificada TMG 7062', ncm: '12011000', cfop: '5102', uCom: 'SC', qCom: 80, vUnCom: 240, vProd: 19200, desconto: 0, frete: 450, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: 3200 }],
    pagamentos: [{ tPag: '15', vPag: 19650, label: 'Boleto bancário' }],
    valor: 19650, valorDeclarado: 19650, pesoKg: 3200, infCpl: 'Ambiente de Produção · Filial BA.',
    timeline: [{ t: new Date('2026-12-28T16:40:00-03:00'), title: 'Autorizado pela SEFAZ-BA', desc: 'Protocolo 129260048190012', tone: 'success' }],
    events: []
  });

  DB.nfe.push({
    id: 'nfe-sp-prod-19239', type: 'nfe', filialId: 'SP', ambiente: 'producao', viagemId: 'V-028',
    serie: 1, numero: 19239, chave: makeChave(sp, 55, 1, 19239), protocolo: '135260192390118',
    emissao: new Date('2026-12-28T14:22:00-03:00'), status: 'autorizada', versao: 2,
    natOp: 'Venda de mercadoria adquirida de terceiros', tpNF: '1', idDest: '1', indFinal: '0', indPres: '1',
    emitente: clone(sp), destinatario: clone(pessoaById('p5')), modFrete: '0',
    desconto: 0, frete: 0, seguro: 0, outras: 0,
    itens: [{ nItem: 1, cProd: 'EMB-022', cEAN: 'SEM GTIN', xProd: 'Embalagem big bag 1000 kg reforçada', ncm: '63053200', cfop: '5102', uCom: 'UN', qCom: 500, vUnCom: 19.90, vProd: 9950, desconto: 0, frete: 0, orig: '0', cst: '00', aliqIcms: 18, indTot: '1', pesoKg: 950 }],
    pagamentos: [{ tPag: '15', vPag: 9950, label: 'Boleto bancário' }],
    valor: 9950, valorDeclarado: 9950, pesoKg: 950, infCpl: 'Ambiente de Produção · Filial SP.',
    timeline: [{ t: new Date('2026-12-28T14:22:00-03:00'), title: 'Autorizado pela SEFAZ-SP', desc: 'Protocolo 135260192390118', tone: 'success' }],
    events: []
  });

  // CT-e 411 da Viagem V-024 (Luís Eduardo Magalhães -> Barreiras, R$ 2.400,00, 5 NF-e)
  const cte24Key = makeChave(ba, 57, 2, 411);
  DB.cte.push({
    id: 'cte-ba-sim-411',
    type: 'cte', filialId: 'BA', ambiente: 'simulacao', viagemId: 'V-024',
    serie: 2, numero: 411, chave: cte24Key, protocolo: '229260004119821',
    emissao: new Date('2026-12-29T09:05:00-03:00'),
    status: 'autorizada', versao: 2,
    cfop: '5353', natOp: 'Prestação de serviço de transporte estadual',
    tpCTe: '0', tpServ: '0', modal: '01', retira: '1', xDetRetira: '',
    munEnvio: '2919553', munIni: '2919553', munFim: '2903201',
    emitente: clone(ba),
    remetente: clone(pessoaById('p1')),
    destinatario: clone(pessoaById('p2')),
    expedidor: null, recebedor: null,
    tomaTipo: 'toma3', tomaCod: '3', toma4: null,
    indIEToma: '1',
    infNFe: nfeBAKeys.map((ch, i) => ({ chave: ch, origem: 'Importado XML', nNF: 1477 + i, vNF: v24Items[i].val })),
    proPred: 'Insumos agrícolas (sementes e fertilizantes)',
    vCarga: 48000.00,
    vAverb: 48000.00,
    infQ: [{ cUnid: '01', tpMed: 'PESO BRUTO', qCarga: 1250 }],
    rntrc: ba.rntrc,
    componentes: [
      { xNome: 'Frete peso / valor', vComp: 2100.00 },
      { xNome: 'Pedágio / GRIS', vComp: 300.00 }
    ],
    vTPrest: 2400.00,
    vRec: 2400.00,
    valor: 2400.00,
    cst: '00', aliqIcms: 12,
    timeline: [
      { t: new Date('2026-12-29T08:58:00-03:00'), title: '5 NF-e importadas via XML', desc: 'Rota e carga sugeridas automaticamente.', tone: 'neutral' },
      { t: new Date('2026-12-29T09:05:00-03:00'), title: 'Autorizado na simulação SVRS', desc: 'Protocolo 229260004119821', tone: 'success' }
    ],
    events: []
  });

  // CT-e Produção SP
  DB.cte.push({
    id: 'cte-sp-prod-8909', type: 'cte', filialId: 'SP', ambiente: 'producao', viagemId: 'V-028',
    serie: 1, numero: 8909, chave: makeChave(sp, 57, 1, 8909), protocolo: '135260089090331',
    emissao: new Date('2026-12-28T15:10:00-03:00'), status: 'autorizada', versao: 2,
    cfop: '5353', natOp: 'Prestação de serviço de transporte', tpCTe: '0', tpServ: '0', modal: '01', retira: '1',
    munEnvio: '3509502', munIni: '3509502', munFim: '3548500',
    emitente: clone(sp), remetente: clone(pessoaById('p5')), destinatario: clone(pessoaById('p6')),
    tomaTipo: 'toma3', tomaCod: '0', indIEToma: '1',
    infNFe: [{ chave: makeChave(sp, 55, 1, 19239), origem: 'Importado XML', nNF: 19239, vNF: 9950 }],
    proPred: 'Embalagens big bag', vCarga: 9950, vAverb: 9950,
    infQ: [{ cUnid: '01', tpMed: 'PESO BRUTO', qCarga: 950 }], rntrc: sp.rntrc,
    componentes: [{ xNome: 'Frete peso', vComp: 1850 }],
    vTPrest: 1850, vRec: 1850, valor: 1850, cst: '00', aliqIcms: 12,
    timeline: [{ t: new Date('2026-12-28T15:10:00-03:00'), title: 'Autorizado pela SEFAZ-SP', desc: 'Protocolo 135260089090331', tone: 'success' }],
    events: []
  });

  // CT-e com pendência (rejeição simulada) para demonstrar tratamento de erro
  DB.cte.push({
    id: 'cte-ba-sim-410', type: 'cte', filialId: 'BA', ambiente: 'simulacao',
    serie: 2, numero: 410, chave: makeChave(ba, 57, 2, 410), protocolo: null,
    emissao: new Date('2026-12-28T11:20:00-03:00'), status: 'rejeitada', versao: 1,
    cfop: '5353', natOp: 'Prestação de serviço de transporte estadual', tpCTe: '0', tpServ: '0', modal: '01', retira: '1',
    munEnvio: '2919553', munIni: '2919553', munFim: '2903201',
    emitente: clone(ba), remetente: clone(pessoaById('p1')), destinatario: clone(pessoaById('p3')),
    tomaTipo: 'toma3', tomaCod: '3', indIEToma: '1',
    infNFe: [{ chave: nfeBAKeys[0], origem: 'Digitado', nNF: 1477, vNF: 9600 }],
    proPred: 'Sementes certificadas', vCarga: 9600, vAverb: 9600,
    infQ: [{ cUnid: '01', tpMed: 'PESO BRUTO', qCarga: 400 }], rntrc: ba.rntrc,
    componentes: [{ xNome: 'Frete peso', vComp: 980 }],
    vTPrest: 980, vRec: 1080, valor: 980, cst: '00', aliqIcms: 12,
    rejeicaoAutorizador: { code: '531', rule: 'G048', msg: 'Valor a receber maior que o total da prestação (retorno simulado da SVRS).' },
    timeline: [
      { t: new Date('2026-12-28T11:18:00-03:00'), title: 'Enviado para simulação SVRS', desc: 'Tentativa lógica #1', tone: 'info' },
      { t: new Date('2026-12-28T11:20:00-03:00'), title: 'Rejeição do autorizador · 531 (G048)', desc: 'vRec excede vTPrest em R$ 100,00.', tone: 'danger' }
    ],
    events: []
  });

  // MDF-e 108 da Viagem V-024 (PENDÊNCIA F113 / 684 — falta vincular CIOT!)
  DB.mdfe.push({
    id: 'mdfe-ba-sim-108',
    type: 'mdfe', filialId: 'BA', ambiente: 'simulacao', viagemId: 'V-024',
    serie: 2, numero: 108, chave: makeChave(ba, 58, 2, 108), protocolo: null,
    emissao: new Date('2026-12-29T09:30:00-03:00'),
    status: 'pendencias', versao: 1,
    modal: '1', tpEmit: '1', tpTransp: '2',
    ufIni: 'BA', ufFim: 'BA',
    munCarrega: ['2919553'],
    ufPer: [],
    veiculoId: 'v3',
    condutores: [clone(motoristaById('m1'))],
    reboques: [],
    descargas: [
      { ibge: '2903201', docs: [{ tipo: 'CTe', chave: cte24Key, ref: 'CT-e 411 · 5 NF-e origem' }] }
    ],
    rntrc: ba.rntrc,
    infCIOT: null, // Falta vincular! Dispara F113 / 684
    infPag: { resp: ba.cnpj, vContrato: 2400.00, indPag: '0', componentes: [{ tpComp: '04', vComp: 2400.00, xComp: 'Frete' }], banco: '001', agencia: '1234', pix: '', parcelas: [] },
    prodPred: { tpCarga: '01', xProd: 'Insumos agrícolas', ncm: '12011000', gtin: 'SEM GTIN' },
    seguro: { respSeg: '1', seguradora: 'Porto Seguro Transportes', cnpj: '61.198.164/0001-60', apolice: '1180045527', averbacao: '0001284466190' },
    valor: 48000.00, pesoKg: 1250, qtdCte: 1, qtdNfe: 5,
    timeline: [
      { t: new Date('2026-12-29T09:30:00-03:00'), title: 'MDF-e montado a partir da Viagem V-024', desc: '1 CT-e agrupando 5 NF-e de origem.', tone: 'neutral' },
      { t: new Date('2026-12-29T09:30:00-03:00'), title: 'Validação local baseada na F113 (684)', desc: 'Falta vincular o CIOT do Contrato nº 3.', tone: 'warning' }
    ],
    events: []
  });

  // MDF-e 107 — Carga própria (tpEmit = 2, sem tpTransp) -> NÃO dispara F113 (Caso 05)
  DB.mdfe.push({
    id: 'mdfe-ba-sim-107',
    type: 'mdfe', filialId: 'BA', ambiente: 'simulacao', viagemId: 'V-025',
    serie: 2, numero: 107, chave: makeChave(ba, 58, 2, 107), protocolo: null,
    emissao: new Date('2026-12-29T09:40:00-03:00'),
    status: 'pronto', versao: 1,
    modal: '1', tpEmit: '2', tpTransp: '',
    ufIni: 'BA', ufFim: 'BA',
    munCarrega: ['2919553'], ufPer: [],
    veiculoId: 'v2', condutores: [clone(motoristaById('m3'))], reboques: [],
    descargas: [{ ibge: '2903201', docs: [{ tipo: 'NFe', chave: nfeRateioChave, ref: 'NF-e 1482' }] }],
    rntrc: ba.rntrc, infCIOT: null, infPag: null,
    prodPred: { tpCarga: '05', xProd: 'Embalagens big bag', ncm: '63053200', gtin: 'SEM GTIN' },
    seguro: { respSeg: '1', seguradora: 'Tokio Marine', cnpj: '33.164.021/0001-00', apolice: '998122401', averbacao: '0009912884122' },
    valor: 599.00, pesoKg: 300, qtdCte: 0, qtdNfe: 1,
    timeline: [{ t: new Date('2026-12-29T09:40:00-03:00'), title: 'Pronto para transmissão (Carga própria)', desc: 'Sem contratação de terceiros — F113 não aplicada.', tone: 'info' }],
    events: []
  });

  // MDF-e Produção BA (autorizado em trânsito)
  DB.mdfe.push({
    id: 'mdfe-ba-prod-343', type: 'mdfe', filialId: 'BA', ambiente: 'producao',
    serie: 1, numero: 343, chave: makeChave(ba, 58, 1, 343), protocolo: '129260003430199',
    emissao: new Date('2026-12-28T07:50:00-03:00'), status: 'autorizada', versao: 2,
    modal: '1', tpEmit: '1', tpTransp: '2', ufIni: 'BA', ufFim: 'DF',
    munCarrega: ['2919553'], ufPer: ['GO'], veiculoId: 'v3', condutores: [clone(motoristaById('m1'))], reboques: [],
    descargas: [{ ibge: '5300108', docs: [{ tipo: 'CTe', chave: makeChave(ba, 57, 1, 1204), ref: 'CT-e 1204' }] }],
    rntrc: ba.rntrc, infCIOT: { codigo: '584019283746', verif: '8291', respDoc: ba.cnpj },
    infPag: { resp: ba.cnpj, vContrato: 8900, indPag: '0', componentes: [{ tpComp: '04', vComp: 8900, xComp: 'Frete' }], banco: '001', agencia: '1234', pix: '', parcelas: [] },
    prodPred: { tpCarga: '01', xProd: 'Grãos a granel', ncm: '12019000', gtin: 'SEM GTIN' },
    seguro: { respSeg: '1', seguradora: 'Porto Seguro Transportes', cnpj: '61.198.164/0001-60', apolice: '1180045527', averbacao: '0001284466900' },
    valor: 92000, pesoKg: 28000, qtdCte: 1, qtdNfe: 0,
    timeline: [{ t: new Date('2026-12-28T07:50:00-03:00'), title: 'Autorizado · Em trânsito', desc: 'Aguardando encerramento após descarga.', tone: 'success' }],
    events: []
  });

  // CIOT — Contrato nº 3 (ainda SEM CIOT emitido na Viagem V-024! Coral Sistemas p. 4)
  DB.ciot.push({
    id: 'ciot-ba-sim-24',
    type: 'ciot', filialId: 'BA', ambiente: 'simulacao', viagemId: 'V-024',
    contratoNum: 3,
    serie: 1, numero: 24,
    codigo: null, verif: null, protocolo: null,
    emissao: new Date('2026-12-29T09:10:00-03:00'),
    status: 'rascunho', versao: 1,
    dispensaArt29: false, motivoDispensa: '',
    tipoOperacao: '1', // 1 Lotação, 2 Fracionada, 3 TAC-Agregado
    contratante: clone(ba),
    demaisContratantes: [],
    contratado: clone(pessoaById('p7')),
    destinatario: clone(pessoaById('p2')),
    motorista: clone(motoristaById('m1')),
    veiculoId: 'v3',
    implementos: [],
    dataInicio: '2026-12-29', dataFim: '2026-12-30',
    origem: '2919553', destino: '2903201', distanciaKm: 92,
    ncmCarga: '1201', tipoCarga: 'Granel sólido', naturezaCarga: 'Insumos agrícolas',
    pesoKg: 1250, altoDesempenho: false, retornoVazio: false, composicaoVeicular: true,
    valor: 2400.00, pedagio: 120.00, adiantamento: 800.00,
    meioPagamento: 'PIX', titularCredito: 'Marcos Vinícius Oliveira',
    indPag: '0', // 0 à vista, 1 a prazo
    pixChave: '384.912.605-40', pixId: 'E12345678202612291100GM001',
    banco: '', agencia: '', conta: '',
    parcelas: [],
    avisoTransportador: null,
    timeline: [{ t: new Date('2026-12-29T09:10:00-03:00'), title: 'Contrato nº 3 criado · Sem CIOT', desc: 'Aguardando emissão junto à ANTT / IPEF.', tone: 'neutral' }],
    events: []
  });

  // CIOT Tipo 2 Fracionada (Viagem V-026, 2 contratantes — Caso 07)
  DB.ciot.push({
    id: 'ciot-ba-sim-23',
    type: 'ciot', filialId: 'BA', ambiente: 'simulacao', viagemId: 'V-026',
    contratoNum: 2, serie: 1, numero: 23,
    codigo: '741298560312', verif: '4829', protocolo: 'ANTT202600002381',
    emissao: new Date('2026-12-28T13:15:00-03:00'),
    status: 'autorizada', versao: 2,
    dispensaArt29: false, motivoDispensa: '',
    tipoOperacao: '2',
    contratante: clone(ba),
    demaisContratantes: [clone(pessoaById('p4'))],
    contratado: clone(pessoaById('p8')),
    destinatario: clone(pessoaById('p4')),
    motorista: clone(motoristaById('m2')),
    veiculoId: 'v3', implementos: [],
    dataInicio: '2026-12-28', dataFim: '2026-12-31',
    origem: '2919553', destino: '5300108', distanciaKm: 560,
    ncmCarga: '1201', tipoCarga: 'Carga geral', naturezaCarga: 'Produtos fracionados',
    pesoKg: 14800, altoDesempenho: false, retornoVazio: false, composicaoVeicular: false,
    valor: 9800.00, pedagio: 460.00, adiantamento: 3000.00,
    meioPagamento: 'TED', titularCredito: 'Carlos Eduardo Santana',
    indPag: '1', pixChave: '', pixId: '',
    banco: '001', agencia: '1840-5', conta: '44901-2',
    parcelas: [{ num: 1, venc: '2027-01-10', valor: 6800.00 }],
    avisoTransportador: 'Operação registrada em conformidade com a Portaria SUROC 6. Encerrar em até 5 dias após o término previsto.',
    timeline: [{ t: new Date('2026-12-28T13:15:00-03:00'), title: 'CIOT registrado na ANTT (Simulação)', desc: 'Código 741298560312 · Verif. 4829', tone: 'success' }],
    events: []
  });

  // NFS-e / DPS 1.02 (Viagem V-027, transporte municipal em Luís Eduardo Magalhães)
  DB.nfse.push({
    id: 'nfse-ba-sim-87',
    type: 'nfse', filialId: 'BA', ambiente: 'simulacao', viagemId: 'V-027',
    serie: 2, numero: 87, nDPS: '87',
    chave: makeChaveNFSe(ba, 87), protocolo: 'ADN2026000087412',
    emissao: new Date('2026-12-29T10:12:00-03:00'), dCompet: '2026-12-29',
    status: 'autorizada', versao: 2,
    tpEmit: '1', finNFSe: '0',
    opSimpNac: '1', regEspTrib: '0', regApTribSN: '',
    cLocEmi: '2919553', cLocPrestacao: '2919553',
    prestador: clone(ba), tomador: clone(pessoaById('p9')),
    indDest: '0', destinatario: null, intermediario: null,
    cTribNac: '160201', cTribMun: '101', cNBS: '105011100',
    xDescServ: 'Transporte rodoviário municipal de insumos entre depósito central e obra local (comp. 12/2026).',
    vServ: 3200.00, descIncond: 0, descCond: 0,
    tribISSQN: '1', tpRetISSQN: '1', aliq: 3,
    irrf: 48.00, pis: 20.80, cofins: 96.00, csll: 32.00, inss: 0,
    ibscbs: { cst: '000', cClassTrib: '000001' },
    valor: 3200.00,
    timeline: [{ t: new Date('2026-12-29T10:12:00-03:00'), title: 'NFS-e autorizada no ADN (Simulação)', desc: 'DPS v1.02 validada · ISS 3%', tone: 'success' }],
    events: []
  });

  // NFS-e Produção SP
  DB.nfse.push({
    id: 'nfse-sp-prod-2409', type: 'nfse', filialId: 'SP', ambiente: 'producao',
    serie: 1, numero: 2409, nDPS: '2409', chave: makeChaveNFSe(sp, 2409), protocolo: 'ADN2026002409112',
    emissao: new Date('2026-12-28T11:30:00-03:00'), dCompet: '2026-12-28',
    status: 'autorizada', versao: 1, tpEmit: '1', finNFSe: '0',
    opSimpNac: '1', regEspTrib: '0', regApTribSN: '',
    cLocEmi: '3509502', cLocPrestacao: '3509502',
    prestador: clone(sp), tomador: clone(pessoaById('p5')),
    indDest: '0', destinatario: null, intermediario: null,
    cTribNac: '110401', cTribMun: '205', cNBS: '106012000',
    xDescServ: 'Armazenamento e movimentação paletizada de embalagens.',
    vServ: 6800.00, descIncond: 0, descCond: 0, tribISSQN: '1', tpRetISSQN: '1', aliq: 4,
    irrf: 102, pis: 44.2, cofins: 204, csll: 68, inss: 0,
    ibscbs: { cst: '000', cClassTrib: '000001' }, valor: 6800.00,
    timeline: [{ t: new Date('2026-12-28T11:30:00-03:00'), title: 'Autorizado no ADN Nacional', desc: 'Protocolo ADN2026002409112', tone: 'success' }],
    events: []
  });

  // Viagens ("Uma viagem, vários documentos" — p. 6)
  TRIPS.push(
    {
      id: 'V-024',
      titulo: 'Viagem V-024 / Novo MDF-e',
      filialId: 'BA', ambiente: 'simulacao',
      operacao: 'Rodoviário · Prestador de serviço',
      statusViagem: 'Aguardando documentação',
      origemIbge: '2919553', destinoIbge: '2903201',
      pesoKg: 1250, valorMercadorias: 48000.00, valorPrestacao: 2400.00,
      veiculoId: 'v3', motoristaId: 'm1',
      docRefs: { nfe: nfeBAKeys.map((_, i) => `nfe-ba-sim-${1477 + i}`), cte: ['cte-ba-sim-411'], mdfe: ['mdfe-ba-sim-108'], ciot: ['ciot-ba-sim-24'], nfse: [] },
      step: 5
    },
    {
      id: 'V-025',
      titulo: 'Viagem V-025 / Carga Própria',
      filialId: 'BA', ambiente: 'simulacao',
      operacao: 'Rodoviário · Carga própria (sem frete contratado)',
      statusViagem: 'Pronta para partida',
      origemIbge: '2919553', destinoIbge: '2903201',
      pesoKg: 300, valorMercadorias: 599.00, valorPrestacao: 0,
      veiculoId: 'v2', motoristaId: 'm3',
      docRefs: { nfe: ['nfe-ba-sim-1482'], cte: [], mdfe: ['mdfe-ba-sim-107'], ciot: [], nfse: [] },
      step: 5
    },
    {
      id: 'V-026',
      titulo: 'Viagem V-026 / Fracionada DF',
      filialId: 'BA', ambiente: 'simulacao',
      operacao: 'Rodoviário · Carga fracionada (2 contratantes)',
      statusViagem: 'Em trânsito',
      origemIbge: '2919553', destinoIbge: '5300108',
      pesoKg: 14800, valorMercadorias: 84000.00, valorPrestacao: 9800.00,
      veiculoId: 'v3', motoristaId: 'm2',
      docRefs: { nfe: [], cte: [], mdfe: [], ciot: ['ciot-ba-sim-23'], nfse: [] },
      step: 4
    },
    {
      id: 'V-027',
      titulo: 'Viagem V-027 / Transporte Municipal',
      filialId: 'BA', ambiente: 'simulacao',
      operacao: 'Transporte municipal · ISS (DPS 1.02)',
      statusViagem: 'Concluída',
      origemIbge: '2919553', destinoIbge: '2919553',
      pesoKg: 820, valorMercadorias: 12000.00, valorPrestacao: 3200.00,
      veiculoId: 'v2', motoristaId: 'm3',
      docRefs: { nfe: [], cte: [], mdfe: [], ciot: [], nfse: ['nfse-ba-sim-87'] },
      step: 5
    },
    {
      id: 'V-028',
      titulo: 'Viagem V-028 / Produção SP',
      filialId: 'SP', ambiente: 'producao',
      operacao: 'Rodoviário · Prestador de serviço',
      statusViagem: 'Em trânsito',
      origemIbge: '3509502', destinoIbge: '3548500',
      pesoKg: 950, valorMercadorias: 9950.00, valorPrestacao: 1850.00,
      veiculoId: 'v4', motoristaId: 'm3',
      docRefs: { nfe: ['nfe-sp-prod-19239'], cte: ['cte-sp-prod-8909'], mdfe: [], ciot: [], nfse: [] },
      step: 5
    }
  );
}

seedDatabase();

const allDocs = () => DOC_ORDER.flatMap(t => DB[t]);
const findDoc = id => allDocs().find(d => d.id === id) || null;
const scopedDocs = (type = null) => {
  const list = type ? DB[type] : allDocs();
  return list.filter(d => d.filialId === App.filialId && d.ambiente === App.ambiente);
};
const scopedTrips = () => TRIPS.filter(t => t.filialId === App.filialId && t.ambiente === App.ambiente);
const findTrip = id => TRIPS.find(t => t.id === id) || null;
const docTitle = d => d.type === 'ciot'
  ? (d.codigo ? `CIOT ${d.codigo.slice(0, 8)}…-${d.verif}` : `Contrato nº ${d.contratoNum || d.numero} (Sem CIOT)`)
  : `${DOCS[d.type].sigla} nº ${Number(d.numero).toLocaleString('pt-BR')}`;
const docPartyName = d => {
  if (d.type === 'nfe') return d.destinatario?.nome || '—';
  if (d.type === 'nfse') return d.tomador?.nome || '—';
  if (d.type === 'cte') return (d.tomaTipo === 'toma4' && d.toma4) ? d.toma4.nome : (d.tomaCod === '0' ? d.remetente?.nome : d.destinatario?.nome) || '—';
  if (d.type === 'mdfe') return d.condutores?.[0]?.nome || '—';
  if (d.type === 'ciot') return d.contratado?.nome || '—';
  return '—';
};

/* ---------------- Fontes oficiais & contagem do catálogo (p. 14) ---------------- */
const FONTES_CATALOGO = [
  { area: 'CT-e', regs: 521, texto: 'SVRS · MOC 4.00 Anexos I e II · cte_v4.00 e cteModalRodoviario_v4.00 (NT 2026.005 v1.01). Não ativar antecipadamente campos da NT 2027.001.' },
  { area: 'MDF-e', regs: 273, texto: 'SVRS · MOC 3.00b, XML 3.00 · NT 2025.001 v1.03/v1.04 e implantação da F113 (684) em 23/11/2026.' },
  { area: 'CIOT', regs: 57, texto: 'ANTT · Portaria SUROC 6 consolidada (arts. 3–29) · DCS PEF v1.1 (pp. 18–28). Validar RNTRCVeiculo, ContratantesCargaFrac e InfPagamento.' },
  { area: 'NFS-e (DPS)', regs: 324, texto: 'Produção Nacional · Anexo I v1.02 (aba RN DPS) · Guia Web v1.5 · DPS_v1.02 (08/12/2026) e regras de 10/12/2026.' },
  { area: 'NF-e', regs: 1145, texto: 'SVRS · MOC 7.0 · PL 010i v1.02 (XML 4.00) · NT 2025.002 v1.62 e suporte ao CNPJ alfanumérico.' },
  { area: 'Enquadramento', regs: 0, texto: 'LC 87/1996, art. 2º (ICMS) · LC 116/2003, item 16 (ISS) · Receita Federal (CNPJ).' }
];

const CATALOGO_TOTAL = 2320;
