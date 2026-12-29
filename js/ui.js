/* ==========================================================
   GerenteMax · Kit de UI 100% customizado (zero nativos)
   ========================================================== */
const Pop = {
  el: null, anchor: null,
  open(anchor, html, opt = {}) {
    this.close();
    const pop = document.createElement('div');
    pop.className = `pop ${opt.cls || ''}`;
    pop.innerHTML = html;
    $('#layer-pop').appendChild(pop);
    const r = anchor.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const width = Math.min(opt.width || Math.max(r.width, 200), vw - 16);
    pop.style.width = width + 'px';
    let left = opt.align === 'right' ? r.right - width : r.left;
    left = Math.max(8, Math.min(left, vw - width - 8));
    pop.style.left = left + 'px';
    const spaceBelow = vh - r.bottom - 10;
    const spaceAbove = r.top - 10;
    if (spaceBelow < 220 && spaceAbove > spaceBelow) {
      pop.style.bottom = (vh - r.top + 6) + 'px';
    } else {
      pop.style.top = (r.bottom + 6) + 'px';
    }
    requestAnimationFrame(() => pop.classList.add('show'));
    this.el = pop;
    this.anchor = anchor;
    anchor.classList.add('is-open');
    opt.onMount && opt.onMount(pop);
    setTimeout(() => document.addEventListener('mousedown', this._onDoc), 0);
  },
  _onDoc(e) {
    if (!Pop.el) return;
    if (Pop.el.contains(e.target) || (Pop.anchor && Pop.anchor.contains(e.target))) return;
    Pop.close();
  },
  close() {
    document.removeEventListener('mousedown', this._onDoc);
    if (this.anchor) this.anchor.classList.remove('is-open');
    if (this.el) this.el.remove();
    this.el = null;
    this.anchor = null;
  }
};

const SelectRegistry = {};
let selectSeq = 0;

const UI = {
  select({ id = '', value = '', options = [], placeholder = 'Selecione…', icon: ic = '', searchable = false, cls = '', width = 0, onChange }) {
    const key = `sel-${++selectSeq}`;
    SelectRegistry[key] = { value: String(value ?? ''), options, searchable, width, onChange };
    const found = options.find(o => String(o.value) === String(value));
    const lbl = found ? found.label : placeholder;
    return `<button type="button" ${id ? `id="${id}"` : ''} class="select ${cls} ${found ? '' : 'is-empty'}" data-select-key="${key}">
      ${ic ? icon(ic, 15, 'muted') : ''}
      <span class="select-label">${esc(lbl)}</span>
      ${icon('chevDown', 14, 'select-caret')}
    </button>`;
  },

  date({ id = '', value = '', placeholder = 'Selecionar data', onChange }) {
    const key = `dt-${++selectSeq}`;
    SelectRegistry[key] = { value: value || '', onChange, isDate: true };
    return `<button type="button" ${id ? `id="${id}"` : ''} class="select ${value ? '' : 'is-empty'}" data-date-key="${key}">
      ${icon('calendar', 14, 'muted')}
      <span class="select-label">${value ? fmtDate(value) : esc(placeholder)}</span>
    </button>`;
  },

  check(on, attrs = '') {
    return `<button type="button" role="checkbox" aria-checked="${on ? 'true' : 'false'}" class="check ${on ? 'on' : ''}" ${attrs}>${icon('check', 12)}</button>`;
  },

  toggle(on, attrs = '') {
    return `<button type="button" role="switch" aria-checked="${on ? 'true' : 'false'}" class="toggle ${on ? 'on' : ''}" ${attrs}><i></i></button>`;
  },

  menu(anchor, items, opt = {}) {
    const html = items.map((it, i) => {
      if (it.divider) return '<div class="menu-div"></div>';
      if (it.header) return `<div class="menu-head">${esc(it.header)}</div>`;
      return `<button type="button" class="menu-item ${it.danger ? 'danger' : ''} ${it.active ? 'active' : ''}" data-mi="${i}">
        ${it.icon ? icon(it.icon, 15) : ''}
        <span style="flex:1;min-width:0">${esc(it.label)}${it.hint ? `<br><small class="faint" style="font-weight:500">${esc(it.hint)}</small>` : ''}</span>
        ${it.active ? icon('check', 14) : ''}
      </button>`;
    }).join('');
    Pop.open(anchor, html, {
      align: opt.align || 'right',
      width: opt.width || 240,
      onMount(p) {
        p.addEventListener('click', e => {
          const b = e.target.closest('[data-mi]');
          if (!b) return;
          const it = items[+b.dataset.mi];
          Pop.close();
          it && it.onClick && it.onClick();
        });
      }
    });
  }
};

function openCustomSelect(btn) {
  const key = btn.dataset.selectKey;
  const cfg = SelectRegistry[key];
  if (!cfg) return;
  const renderOpts = q => {
    const nq = norm(q);
    return cfg.options.filter(o => !nq || norm(o.label).includes(nq) || norm(o.hint || '').includes(nq)).map(o => `
      <button type="button" class="opt ${String(o.value) === String(cfg.value) ? 'selected' : ''}" data-ov="${esc(o.value)}">
        <span class="opt-txt"><span>${esc(o.label)}</span>${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</span>
        ${String(o.value) === String(cfg.value) ? icon('check', 14) : ''}
      </button>`).join('') || `<div class="muted" style="padding:14px;text-align:center;font-size:12px">Nenhuma opção encontrada.</div>`;
  };
  const html = `${cfg.searchable ? `<div class="pop-search">${icon('search', 14)}<input type="text" placeholder="Buscar…" autocomplete="off"></div>` : ''}<div class="opt-list">${renderOpts('')}</div>`;
  Pop.open(btn, html, {
    width: cfg.width || Math.max(btn.getBoundingClientRect().width, 220),
    onMount(p) {
      const inp = $('input', p);
      const list = $('.opt-list', p);
      if (inp) {
        inp.addEventListener('input', () => list.innerHTML = renderOpts(inp.value));
        setTimeout(() => inp.focus(), 20);
      }
      p.addEventListener('click', e => {
        const b = e.target.closest('[data-ov]');
        if (!b) return;
        const val = b.dataset.ov;
        cfg.value = val;
        const found = cfg.options.find(o => String(o.value) === String(val));
        btn.classList.toggle('is-empty', !found);
        $('.select-label', btn).textContent = found ? found.label : '';
        Pop.close();
        cfg.onChange && cfg.onChange(val);
      });
    }
  });
}

function openCustomDate(btn) {
  const key = btn.dataset.dateKey;
  const cfg = SelectRegistry[key];
  if (!cfg) return;
  let cur = cfg.value ? new Date(cfg.value + 'T12:00:00') : new Date(TODAY);
  const draw = p => {
    const y = cur.getFullYear(), m = cur.getMonth();
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < first; i++) cells.push('<span></span>');
    for (let d = 1; d <= days; d++) {
      const iso = `${y}-${pad(m + 1)}-${pad(d)}`;
      cells.push(`<button type="button" class="cal-day ${iso === cfg.value ? 'sel' : ''} ${iso === toISO(TODAY) ? 'today' : ''}" data-day="${iso}">${d}</button>`);
    }
    p.innerHTML = `<div class="cal">
      <div class="cal-head">
        <button type="button" class="icon-btn sm" data-mv="-1">${icon('chevLeft', 15)}</button>
        <strong style="font-size:13px">${MESES[m]} ${y}</strong>
        <button type="button" class="icon-btn sm" data-mv="1">${icon('chevRight', 15)}</button>
      </div>
      <div class="cal-dow">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="cal-grid">${cells.join('')}</div>
    </div>`;
  };
  Pop.open(btn, '', {
    width: 266,
    onMount(p) {
      draw(p);
      p.addEventListener('click', e => {
        const mv = e.target.closest('[data-mv]');
        if (mv) { cur = new Date(cur.getFullYear(), cur.getMonth() + Number(mv.dataset.mv), 1); draw(p); return; }
        const day = e.target.closest('[data-day]');
        if (day) {
          cfg.value = day.dataset.day;
          btn.classList.remove('is-empty');
          $('.select-label', btn).textContent = fmtDate(cfg.value);
          Pop.close();
          cfg.onChange && cfg.onChange(cfg.value);
        }
      });
    }
  });
}

document.addEventListener('click', e => {
  const s = e.target.closest('[data-select-key]');
  if (s) { openCustomSelect(s); return; }
  const d = e.target.closest('[data-date-key]');
  if (d) { openCustomDate(d); return; }
});

/* ---------------- Modal centralizado ---------------- */
const Modal = {
  stack: [],
  open(o) {
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal-backdrop"></div><div class="modal ${o.size || ''}" role="dialog" aria-modal="true">
      ${o.hideHeader ? '' : `<div class="modal-head">
        ${o.icon ? `<div class="modal-ic">${icon(o.icon, 19)}</div>` : ''}
        <div class="modal-titles"><h3>${esc(o.title || '')}</h3>${o.subtitle ? `<p>${esc(o.subtitle)}</p>` : ''}</div>
        ${o.dismissible === false ? '' : `<button type="button" class="icon-btn" data-close aria-label="Fechar">${icon('x', 18)}</button>`}
      </div>`}
      <div class="modal-body">${o.body || ''}</div>
      ${o.actions ? `<div class="modal-foot">${o.actions.map((a, i) => `<button type="button" class="btn ${a.kind || 'ghost'}" data-mact="${i}">${a.icon ? icon(a.icon, 15) : ''}${esc(a.label)}</button>`).join('')}</div>` : ''}
    </div>`;
    $('#layer-modal').appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('show'));
    const ref = {
      el: wrap,
      dismissible: o.dismissible !== false,
      closed: false,
      close() {
        if (ref.closed) return;
        ref.closed = true;
        wrap.classList.remove('show');
        setTimeout(() => wrap.remove(), 220);
        Modal.stack = Modal.stack.filter(x => x !== ref);
        o.onClose && o.onClose();
      }
    };
    wrap.addEventListener('click', e => {
      if (e.target.closest('[data-close]') || (e.target.classList.contains('modal-backdrop') && ref.dismissible)) {
        ref.close();
        return;
      }
      const a = e.target.closest('[data-mact]');
      if (a && o.actions) {
        const act = o.actions[+a.dataset.mact];
        const res = act.onClick ? act.onClick(ref, a) : undefined;
        if (res !== false) ref.close();
      }
    });
    Modal.stack.push(ref);
    o.onMount && o.onMount($('.modal', wrap), ref);
    return ref;
  },
  confirm({ title, msg, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false }) {
    return new Promise(resolve => {
      let answered = false;
      Modal.open({
        title,
        icon: danger ? 'alert' : 'info',
        size: 'sm',
        body: `<p style="font-size:13px;line-height:1.5;color:var(--cb-muted)">${esc(msg)}</p>`,
        actions: [
          { label: cancelLabel, kind: 'ghost', onClick: () => { answered = true; resolve(false); } },
          { label: confirmLabel, kind: danger ? 'danger' : 'primary', onClick: () => { answered = true; resolve(true); } }
        ],
        onClose: () => { if (!answered) resolve(false); }
      });
    });
  }
};

/* ---------------- Toasts ---------------- */
function toast({ title, msg = '', tone = 'success', duration = 3600 }) {
  const ic = { success: 'checkCircle', danger: 'xCircle', warning: 'alert', info: 'info' }[tone] || 'info';
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon(ic, 17)}<div style="flex:1;min-width:0"><strong>${esc(title)}</strong>${msg ? `<span>${esc(msg)}</span>` : ''}</div><button type="button" class="icon-btn sm" aria-label="Fechar">${icon('x', 13)}</button>`;
  $('#layer-toast').appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  const kill = () => { el.classList.remove('show'); setTimeout(() => el.remove(), 220); };
  $('button', el).onclick = kill;
  setTimeout(kill, duration);
}

function copyText(txt, label = 'Copiado') {
  try { navigator.clipboard && navigator.clipboard.writeText(String(txt)); } catch {}
  toast({ title: label, msg: String(txt).length > 52 ? String(txt).slice(0, 52) + '…' : String(txt), tone: 'info', duration: 2400 });
}

/* ---------------- Command Palette (Ctrl+K) ---------------- */
const Palette = {
  el: null,
  open() {
    if (this.el) { this.close(); return; }
    const wrap = document.createElement('div');
    wrap.className = 'pal-wrap';
    wrap.innerHTML = `<div class="pal-backdrop"></div><div class="pal" role="dialog" aria-label="Busca rápida">
      <div class="pal-input">${icon('search', 17)}<input type="text" placeholder="Buscar viagem, documento, editor ou caso de aceite…" autofocus><button type="button" class="icon-btn sm" data-pclose>${icon('x', 15)}</button></div>
      <div class="pal-list" id="palList"></div>
    </div>`;
    $('#layer-palette').appendChild(wrap);
    this.el = wrap;
    const inp = $('input', wrap);
    const list = $('#palList', wrap);

    const items = () => [
      { label: 'Viagens (Hub V-024)', hint: 'Uma viagem, vários documentos', icon: 'route', go: () => location.hash = '#/viagens' },
      { label: 'Central & CRM', hint: 'Qual fluxo abrir? + Faturamento parcial + Lista fiscal', icon: 'grid', go: () => location.hash = '#/central' },
      { label: 'Novo CT-e (Modelo 57)', hint: 'Editor em 6 etapas · MOC 4.00', icon: 'truck', go: () => location.hash = '#/editor/cte' },
      { label: 'Novo MDF-e (Modelo 58)', hint: 'Descargas por município · F113 / F55', icon: 'clipboard', go: () => location.hash = '#/editor/mdfe' },
      { label: 'Novo CIOT (ANTT)', hint: 'DCS PEF v1.1 · Piso mínimo e Pix', icon: 'shield', go: () => location.hash = '#/editor/ciot' },
      { label: 'Nova NFS-e (DPS 1.02)', hint: 'Padrão Nacional · E0908/E0910/E0313', icon: 'briefcase', go: () => location.hash = '#/editor/nfse' },
      { label: 'Nova NF-e (Modelo 55)', hint: 'Rateio exato de centavos · MOC 7.0', icon: 'fileText', go: () => location.hash = '#/editor/nfe' },
      { label: 'Casos de Aceite (14 cenários)', hint: 'Roteiro de testes p. 13 com execução automática', icon: 'badgeCheck', go: () => location.hash = '#/aceite' },
      { label: 'Configurações & Fontes', hint: 'Filiais, séries, certificado e referências', icon: 'settings', go: () => location.hash = '#/config' },
      ...scopedDocs().slice(0, 8).map(d => ({
        label: docTitle(d),
        hint: `${DOCS[d.type].sigla} · ${docPartyName(d)} · ${STATUS[d.status].label}`,
        icon: DOCS[d.type].icon,
        go: () => { Palette.close(); openDocModal(d); }
      }))
    ];

    const render = q => {
      const nq = norm(q);
      const filtered = items().filter(x => !nq || norm(x.label + ' ' + x.hint).includes(nq));
      list.innerHTML = filtered.map((x, i) => `<button type="button" class="pal-item" data-pi="${i}">${icon(x.icon, 16)}<div><strong>${esc(x.label)}</strong><small>${esc(x.hint)}</small></div></button>`).join('') || `<div class="muted" style="padding:18px;text-align:center;font-size:12.5px">Nenhum resultado encontrado.</div>`;
      list.onclick = e => {
        const b = e.target.closest('[data-pi]');
        if (!b) return;
        const item = filtered[+b.dataset.pi];
        this.close();
        item && item.go();
      };
    };
    render('');
    inp.addEventListener('input', () => render(inp.value));
    wrap.addEventListener('click', e => {
      if (e.target.classList.contains('pal-backdrop') || e.target.closest('[data-pclose]')) this.close();
    });
    setTimeout(() => inp.focus(), 20);
  },
  close() {
    if (this.el) this.el.remove();
    this.el = null;
  }
};

document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    Palette.open();
    return;
  }
  if (e.key === 'Escape') {
    if (Pop.el) { Pop.close(); return; }
    if (Palette.el) { Palette.close(); return; }
    const top = Modal.stack[Modal.stack.length - 1];
    if (top && top.dismissible) top.close();
  }
});
