/* Bolsa de Night City · interfaz multijugador
   Login contra usuarios.txt (usuario:contraseña:rol). Datos compartidos en Firestore:
   market/state (estado del mercado), weeks/wNNNN (noticieros publicados), gm/* (borrador y
   ganchos de la Mano Negra) y accounts/<usuario> (cartera de cada jugador). */
{
  const NC = window.NC;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wid = n => 'w' + String(n).padStart(4, '0');
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const cls = r => r > 0.00005 ? 'up' : r < -0.00005 ? 'down' : 'flat';
  const sign = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v);
  const parseNum = v => { const s = String(v == null ? '' : v).trim().replace(/\s/g, ''); if (!s) return NaN; return Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); };
  const TABS = [['mercado', 'Mercado'], ['noticiero', 'Noticiero'], ['cuenta', 'Mi cuenta'], ['historial', 'Historial'], ['ranking', 'Ranking'], ['afics', 'AFICS'], ['mano-negra', 'Mano Negra']];
  const IC = {
    mercado: '<path d="M4 19V5M4 19h16M7 15l4-5 3 3 5-7"/>',
    noticiero: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 21h8M12 17v4M7 9h6M7 12h4"/>',
    cuenta: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M15 14.5h3"/>',
    historial: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    ranking: '<path d="M8 21h8M12 16v5M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4.5v1A3 3 0 0 0 7 10M17 6h2.5v1A3 3 0 0 1 17 10"/>',
    'mano-negra': '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5M14 10.5V5.5a1.5 1.5 0 0 1 3 0V12M17 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L4 14.6a1.5 1.5 0 0 1 2.4-1.8L8 14.5"/>',
    afics: '<path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5"/><path d="M12 6.5l5.5 10h-11z"/><circle cx="12" cy="12.6" r="1.2"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    salir: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4"/>',
    ojo: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    ojoNo: '<path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'
  };
  const icon = k => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>';
  const LOGK = { C: 'Compra', V: 'Venta', A: 'Ajuste de la Mano Negra', X: 'Apertura de cuenta', R: 'Reinicio', D: 'Dividendo', P: 'Préstamo', B: 'Devolución del préstamo', I: 'Interés del préstamo', M: 'Cobradores', Q: 'Quiebra', U: 'Rumor (ya no existe)', Z: 'Orden cancelada', E: 'Ingreso', W: 'Egreso' };
  const PUBLIC_EV = new Set(['tend_up', 'tend_down', 'pullback', 'correccion', 'rebote', 'gato', 'cisne', 'giro']);

  const S = {
    mode: 'loading', db: null, user: null, assets: null, me: { id: null, owner: false },
    market: null, mLoaded: false, accounts: {}, aLoaded: false,
    weekN: null, weekDoc: null, weekLoaded: false, gmWeek: null,
    draft: null, draftDirty: false, busy: '',
    tab: 'mercado', adminTab: 'semana', asPlayer: false,
    follow: null, sheet: null, tf: { side: 'C', q: 1, err: '' }, accErr: '',
    editAcc: null, corpForm: null, names: {}, timeout: false, err: '',
    histCorp: null, histAll: false, users: [], loginErr: '', ffN: 4, table: { events: [] }, plKind: 'mover',
    gran: (() => { try { return localStorage.getItem('ncx-gran') === 'mes' ? 'mes' : 'sem'; } catch (e) { return 'sem'; } })()
  };
  try { S.follow = localStorage.getItem('ncx-follow') || null; } catch (e) { }

  /* ================= base local (modo demo) ================= */
  function MemoryDB(key, lag) {
    let data = {};
    const pause = () => lag > 0 ? sleep(lag) : Promise.resolve();
    try { data = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { data = {}; }
    const subs = new Set();
    const save = () => { try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { } };
    const notify = () => { for (const f of Array.from(subs)) f(); };
    const merge = (a, b) => { const o = Object.assign({}, a); for (const k in b) { o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) ? merge(a[k], b[k]) : b[k]; } return o; };
    const meta = { fromCache: false, hasPendingWrites: false };
    const snap = p => ({ id: p.split('/').pop(), exists: p in data, data: () => clone(data[p]), metadata: meta });
    const inColl = (c, p) => p.startsWith(c + '/') && p.slice(c.length + 1).indexOf('/') === -1;
    function docRef(p) {
      return {
        id: p.split('/').pop(), path: p,
        get: async () => { await pause(); return snap(p); },
        set: async v => { await pause(); data[p] = clone(v); save(); setTimeout(notify, 0); },
        update: async v => { await pause(); if (!(p in data)) throw { code: 'invalid_argument', message: 'El documento no existe.' }; data[p] = merge(data[p], clone(v)); save(); setTimeout(notify, 0); },
        delete: async () => { await pause(); delete data[p]; save(); setTimeout(notify, 0); },
        onSnapshot: next => { const f = () => next(snap(p)); subs.add(f); setTimeout(f, 0); return () => subs.delete(f); },
        collection: c => collRef(p + '/' + c)
      };
    }
    function collRef(c, o) {
      o = o || {};
      const run = () => {
        let docs = Object.keys(data).filter(p => inColl(c, p)).sort().map(snap);
        if (o.order) { const f = o.order[0], d = o.order[1] === 'desc' ? -1 : 1; docs.sort((a, b) => { const x = a.data()[f], y = b.data()[f]; return (x < y ? -1 : x > y ? 1 : 0) * d; }); }
        if (o.limit) docs = docs.slice(0, o.limit);
        return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: meta };
      };
      return {
        path: c,
        doc: id => docRef(c + '/' + (id || Math.random().toString(36).slice(2, 12))),
        orderBy: (f, d) => collRef(c, Object.assign({}, o, { order: [f, d] })),
        limit: n => collRef(c, Object.assign({}, o, { limit: n })),
        where: () => collRef(c, o),
        get: async () => { await pause(); return run(); },
        onSnapshot: next => { const f = () => next(run()); subs.add(f); setTimeout(f, 0); return () => subs.delete(f); }
      };
    }
    return { doc: docRef, collection: p => collRef(p) };
  }

  /* ================= escrituras ================= */
  const wq = new Map();
  function enqueue(path, fn) {
    const prev = wq.get(path) || Promise.resolve();
    const p = prev.catch(() => { }).then(() => retry(fn));
    wq.set(path, p);
    return p;
  }
  async function retry(fn) {
    try { return await fn(); } catch (e) {
      if (e && e.code === 'unavailable') { await sleep(400 + Math.random() * 600); return fn(); }
      throw e;
    }
  }
  const dset = (p, v) => enqueue(p, () => S.db.doc(p).set(v));
  const dupd = (p, v) => enqueue(p, () => S.db.doc(p).update(v));
  const ddel = p => enqueue(p, () => S.db.doc(p).delete());
  function errMsg(e) {
    const c = e && e.code;
    if (c === 'invalid_argument') return 'La base rechazó la operación: el dato no es válido.';
    if (c === 'denied') return 'Firebase rechazó la operación: la sesión no tiene permiso. Recargá la página.';
    if (c === 'not_found') return 'Ese dato ya no existe en la base. Recargá la página.';
    if (c === 'quota_exceeded') return 'Se agotó la cuota gratuita diaria de Firebase. Vuelve a andar cuando se renueva, alrededor de las 4 o 5 de la mañana (hora argentina).';
    if (c === 'resource_exhausted') return 'Demasiadas operaciones seguidas. Esperá unos segundos y probá de nuevo.';
    if (c === 'unavailable') return 'La bolsa no responde. Probá de nuevo en un momento.';
    return (e && e.message) ? String(e.message) : 'Algo salió mal.';
  }
  let toastT = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4200);
  }

  /* ================= espera ================= */
  /* Cartel de carga para todo lo que hay que esperar. Las esperas anidadas comparten el mismo cartel:
     la de afuera pone el título y las de adentro pasan a ser el paso que se muestra debajo. */
  const SPIN = '<span class="ld-c sm" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
  const loadingHTML = t => '<div class="loading" role="status">' + SPIN + '<span>' + esc(t) + '</span></div>';
  const LD = { n: 0, shown: false, t: null, since: 0, msg: '', step: '', off: [] };
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  function ldPaint() {
    const m = $('#ld-msg'), s = $('#ld-step');
    if (m) m.textContent = LD.msg || 'Procesando…';
    if (s) s.textContent = LD.step || '';
  }
  /* Mientras se espera, el resto de la página queda inerte: no se puede tocar ni tabular. */
  function ldLock() {
    if (LD.off.length) return;
    const el = $('#loader');
    for (const n of Array.from(document.body.children)) if (n !== el && n.id !== 'toast' && n.tagName !== 'SCRIPT' && !n.inert) { n.inert = true; LD.off.push(n); }
  }
  function ldRelease() { for (const n of LD.off) n.inert = false; LD.off = []; }
  function ldShow() {
    clearTimeout(LD.t); LD.t = null;
    const el = $('#loader'); if (!el) return;
    if (!LD.shown) { LD.shown = true; LD.since = Date.now(); el.hidden = false; }
    ldLock(); ldPaint();
  }
  function ldHide() {
    if (LD.n > 0 || !LD.shown) return;
    LD.shown = false;
    const el = $('#loader'); if (el) el.hidden = true;
  }
  function step(t) { LD.step = t || ''; if (LD.shown) ldPaint(); }
  const prog = label => (k, n) => step(label + ': ' + k + ' de ' + n);
  /* quick: para operaciones cortas (guardar, operar). El cartel aparece recién si tarda más de 250 ms. */
  async function busy(msg, fn, quick) {
    const outer = LD.n === 0, prev = { msg: LD.msg, step: LD.step };
    LD.n++;
    if (outer) { LD.msg = msg; LD.step = ''; S.busy = msg; } else LD.step = msg;
    if (LD.shown) { ldLock(); ldPaint(); }
    else if (quick) { if (!LD.t) LD.t = setTimeout(ldShow, 250); }
    else { ldShow(); await nextFrame(); }
    try { return await fn(); }
    finally {
      LD.n--;
      if (LD.n > 0) { LD.msg = prev.msg; LD.step = prev.step; if (LD.shown) ldPaint(); }
      else {
        S.busy = ''; LD.msg = ''; LD.step = '';
        clearTimeout(LD.t); LD.t = null;
        ldRelease();   // se libera ya, para que el foco vuelva a donde corresponde
        if (LD.shown) setTimeout(ldHide, Math.max(0, 400 - (Date.now() - LD.since)));   // el cartel queda al menos 400 ms, sin parpadeos
      }
    }
  }

  /* ================= consultas ================= */
  const isAdmin = () => S.me.owner && !S.asPlayer;
  const showPhases = () => isAdmin() || !!(S.market && S.market.cfg && S.market.cfg.showPhase);
  const pubPhase = p => (p === 'acum' || p === 'dist') ? 'rango' : p;
  const phaseName = p => p === 'rango' ? 'Rango lateral' : (NC.PHASES[p] ? NC.PHASES[p].nombre : p);
  function myAccId() {
    if (S.me.id && S.accounts[S.me.id]) return S.me.id;
    if (S.follow && S.accounts[S.follow]) return S.follow;
    return null;
  }
  const accName = (id, a) => (a && a.alias) || (a && a.owner && S.names[a.owner]) || 'Sin alias';
  const corpsOf = ex => S.market.order.filter(k => S.market.corps[k] && S.market.corps[k].ex === ex);
  const weekChange = c => c.hist && c.hist.length > 1 ? c.price / c.hist[c.hist.length - 2] - 1 : 0;
  const lastSum = () => S.market && S.market.sum.length ? S.market.sum[S.market.sum.length - 1] : null;
  function normalizeMarket(d) {
    const m = clone(d);
    m.cfg = Object.assign({}, NC.DEFAULT_CFG, m.cfg || {});
    m.sum = m.sum || []; m.order = (m.order || []).filter(k => m.corps && m.corps[k]);
    return m;
  }

  /* ================= gráficos ================= */
  const CH = new Map();
  function fig(key, spec, extra) {
    CH.set(key, spec);
    return '<div class="fig ' + (extra || '') + '" data-k="' + esc(key) + '" role="img" aria-label="' + esc(spec.label || 'Gráfico') + '"><svg></svg></div>';
  }
  function drawFig(el) {
    const spec = CH.get(el.dataset.k); const svg = el.querySelector('svg');
    if (!spec || !svg) return;
    const W = el.clientWidth, H = el.clientHeight;
    if (W < 40 || H < 40) return;
    const xs = spec.x;
    if (!xs || xs.length < 2) { svg.innerHTML = '<text class="ax" x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle">Todavía no hay historia para graficar</text>'; return; }
    const narrow = W < 420;
    const pl = 6, pr = narrow ? 50 : 62, pt = 10, pb = 22;
    const vals = spec.series.flatMap(s => s.v.filter(v => v != null && isFinite(v)));
    let lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (lo === hi) { lo *= 0.97; hi *= 1.03; if (lo === hi) { lo -= 1; hi += 1; } }
    const vmin = lo, padv = (hi - lo) * 0.08; lo -= padv; hi += padv;
    if (vmin >= 0 && lo < 0) lo = 0;   // precios e índices nunca muestran un eje negativo
    const x0 = xs[0], x1 = xs[xs.length - 1];
    const X = x => pl + (x - x0) / ((x1 - x0) || 1) * (W - pl - pr);
    const Y = v => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
    const f = spec.fmt || NC.num0;
    let o = '';
    for (const sh of spec.shade || []) {
      const a = Math.max(pl, X(sh.a - 0.5)), b = Math.min(W - pr, X(sh.b + 0.5));
      if (b > a) o += '<rect class="sh ' + sh.c + '" x="' + a.toFixed(1) + '" y="' + pt + '" width="' + (b - a).toFixed(1) + '" height="' + (H - pt - pb) + '"/>';
    }
    for (let i = 0; i <= 3; i++) {
      const v = lo + (hi - lo) * i / 3, y = Y(v);
      o += '<line class="grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>';
      o += '<text class="ax" x="' + (W - pr + 6) + '" y="' + (y + 4).toFixed(1) + '">' + esc(f(v)) + '</text>';
    }
    const xl = i => spec.xl ? spec.xl[i] : 'Sem. ' + xs[i];
    o += '<text class="ax" x="' + pl + '" y="' + (H - 5) + '">' + esc(xl(0)) + '</text><text class="ax" text-anchor="end" x="' + (W - pr) + '" y="' + (H - 5) + '">' + esc(xl(xs.length - 1)) + '</text>';
    if (!narrow && xs.length > 6) { const mi = Math.floor((xs.length - 1) / 2); o += '<text class="ax" text-anchor="middle" x="' + X(xs[mi]).toFixed(1) + '" y="' + (H - 5) + '">' + esc(xl(mi)) + '</text>'; }
    spec.series.forEach((s, si) => {
      const pts = [];
      s.v.forEach((v, i) => { if (v != null && isFinite(v)) pts.push([X(xs[i]), Y(v)]); });
      if (!pts.length) return;
      const line = pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
      if (s.area) o += '<polygon class="area" points="' + line + ' ' + pts[pts.length - 1][0].toFixed(1) + ',' + (H - pb) + ' ' + pts[0][0].toFixed(1) + ',' + (H - pb) + '"/>';
      if (s.ud && pts.length > 1) {
        let up = '', dn = '';
        for (let i = 1; i < pts.length; i++) {
          const seg = 'M' + pts[i - 1][0].toFixed(1) + ' ' + pts[i - 1][1].toFixed(1) + 'L' + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1);
          if (pts[i][1] <= pts[i - 1][1]) up += seg; else dn += seg;
        }
        o += (up ? '<path class="ln u" d="' + up + '"/>' : '') + (dn ? '<path class="ln d" d="' + dn + '"/>' : '');
      } else o += '<polyline class="ln ' + (s.c || '') + '" points="' + line + '"/>';
      if (si === 0) { const lp = pts[pts.length - 1]; o += '<circle class="lastdot" cx="' + lp[0].toFixed(1) + '" cy="' + lp[1].toFixed(1) + '" r="4"/>'; }
    });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = o;
  }
  let ro = null;
  function mountCharts() {
    if (ro) ro.disconnect();
    ro = new ResizeObserver(en => { for (const e of en) drawFig(e.target); });
    $$('.fig[data-k]').forEach(el => { ro.observe(el); drawFig(el); });
  }
  function phaseShade(ph, x0, x1, priv) {
    const out = [];
    for (let w = x0; w <= x1; w++) {
      const p = ph[w]; if (!p) continue;
      const c = priv ? p : pubPhase(p);
      const last = out[out.length - 1];
      if (last && last.c === c && last.b === w - 1) last.b = w; else out.push({ a: w, b: w, c });
    }
    return out;
  }
  /* Semanas o meses: en meses queda el último cierre de cada mes. */
  const monthLabel = iso => { const f = NC.dateParts(iso); return f.mes.slice(0, 3) + ' ' + String(f.anio).slice(-2); };
  function monthly(weeks, vals) {
    const x = [], v = [], xl = [], wk = [];
    let key = null;
    weeks.forEach((w, i) => {
      const iso = NC.weekDate(S.market.start, w), k = iso.slice(0, 7);
      if (k !== key) { key = k; x.push(x.length); v.push(vals[i]); xl.push(monthLabel(iso)); wk.push(w); }
      else { v[v.length - 1] = vals[i]; wk[wk.length - 1] = w; }
    });
    return { x, v, xl, wk };
  }
  function shadeIdx(xs, phs, priv) {
    const out = [];
    xs.forEach((xv, i) => {
      const p = phs[i]; if (!p) return;
      const c = priv ? p : pubPhase(p), last = out[out.length - 1];
      if (last && last.c === c && last.b === xs[i - 1]) last.b = xv; else out.push({ a: xv, b: xv, c });
    });
    return out;
  }
  function series(weeks, vals, all, phs) {
    if (S.gran === 'mes') {
      const M = monthly(weeks, vals), from = all ? 0 : Math.max(0, M.x.length - 24), sl = a => a.slice(from);
      const x = sl(M.x);
      return { x, xl: sl(M.xl), v: sl(M.v), shade: phs ? shadeIdx(x, sl(M.wk).map(w => phs[w]), showPhases()) : null };
    }
    const from = all ? 0 : Math.max(0, weeks.length - 27), x = weeks.slice(from);
    return { x, v: vals.slice(from), shade: phs ? shadeIdx(x, x.map(w => phs[w]), showPhases()) : null };
  }
  const granWord = () => S.gran === 'mes' ? 'mes a mes' : 'semana a semana';
  function exSpec(id, all) {
    const e = S.market.ex[id], weeks = e.hist.map((_, w) => w);
    const z = series(weeks, e.hist, all, e.ph);
    return { x: z.x, xl: z.xl, series: [{ v: z.v, area: true, ud: true }], shade: z.shade, fmt: NC.num0, label: 'Evolución del ' + NC.EXCHANGES[id].idx + ' ' + granWord() };
  }
  function corpSpec(k, all) {
    const c = S.market.corps[k], h = c.hist || [], weeks = h.map((_, i) => (c.listed || 0) + i);
    const z = series(weeks, h, all, null);
    return { x: z.x, xl: z.xl, series: [{ v: z.v, area: true, ud: true }], fmt: v2 => v2 >= 1000 ? NC.num0(v2) : NC.num2(v2), label: 'Precio de ' + c.short + ' ' + granWord() };
  }
  /* Historial de valor limpio: ordenado por semana, sin repetidos y sin semanas que «todavía no pasaron»
     (pueden quedar de un mercado anterior al reinicio). */
  function cleanVh(vh, week) {
    let by = {}, prev = -Infinity;
    for (const v of vh || []) {
      if (!Array.isArray(v) || !isFinite(v[0]) || !isFinite(v[1])) continue;
      if (v[0] < prev) by = {};          // la semana volvió para atrás: hubo un reinicio, lo anterior es de otro mercado
      prev = v[0];
      if (v[0] <= week) by[v[0]] = v[1];
    }
    return Object.keys(by).map(Number).sort((a, b) => a - b).map(w => [w, by[w]]);
  }
  const vhOf = a => cleanVh(a && a.vh, S.market ? S.market.week : Infinity);
  function accSpec(vh) {
    const z = series(vh.map(v => v[0]), vh.map(v => v[1]), true, null);
    return { x: z.x, xl: z.xl, series: [{ v: z.v, area: true, ud: true }], fmt: NC.num0, label: 'Valor de la cuenta ' + granWord() };
  }
  const granToggle = () => '<div class="seg sm" role="group" aria-label="Escala de los gráficos"><button data-act="gran" data-id="sem" aria-pressed="' + (S.gran !== 'mes') + '">Semanas</button><button data-act="gran" data-id="mes" aria-pressed="' + (S.gran === 'mes') + '">Meses</button></div>';
  function legendHTML() {
    const items = showPhases()
      ? [['acum', 'Acumulación'], ['alza', 'Tendencia alcista'], ['dist', 'Distribución'], ['baja', 'Tendencia bajista']]
      : [['alza', 'Tendencia alcista'], ['rango', 'Rango lateral'], ['baja', 'Tendencia bajista']];
    return '<div class="legend">' + items.map(i => '<span><i style="background:var(--' + i[0] + ')"></i>' + i[1] + '</span>').join('') + '</div>';
  }
  function spark(vals, up) {
    if (!vals || vals.length < 2) return '<svg class="spark" aria-hidden="true"></svg>';
    const lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), sp = (hi - lo) || 1;
    const pts = vals.map((v, i) => (i / (vals.length - 1) * 100).toFixed(1) + ',' + (25 - (v - lo) / sp * 22).toFixed(1)).join(' ');
    return '<svg class="spark ' + (up ? 'up' : 'down') + '" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '" vector-effect="non-scaling-stroke"/></svg>';
  }

  /* ================= piezas ================= */
  function emblem(c, size) {
    const col = /^#[0-9a-f]{3,8}$/i.test(c.color || '') ? c.color : '#7a6a6a';
    const g = esc(Array.from(String(c.glyph || c.tk || '?')).slice(0, 3).join(''));
    let img = '';
    if (c.imgData && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(c.imgData)) img = '<img src="' + c.imgData + '" alt="">';
    return '<span class="emb" style="--c:' + col + ';--s:' + (size || 36) + 'px"><span class="emb-g">' + g + '</span>' + img + '</span>';
  }
  function die(n, e, b) {
    return '<div class="die b-' + b + '" title="Tirada efectiva ' + e + ' (natural ' + n + ')"><svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<polygon points="32,2 60,17 60,47 32,62 4,47 4,17"/><path class="f" d="M32 2v14M60 17l-13 7M60 47l-13-7M32 62V48M4 47l13-7M4 17l13 7"/>' +
      '<polygon class="f" points="32,16 47,24 47,40 32,48 17,40 17,24"/></svg><b>' + e + '</b><small>' + (n !== e ? 'nat. ' + n : '1d60') + '</small></div>';
  }
  /* Lo que ve un jugador: cómo cerró el mercado, sin tiradas. */
  function marketText(x) {
    let s = (NC.BANDS[x.b] ? NC.BANDS[x.b].nombre : '') + ' ' + NC.intensity(x.e);
    if (x.ev && PUBLIC_EV.has(x.ev)) s += ' · ' + NC.EVENTS[x.ev];
    return s.trim();
  }
  const weekText = x => isAdmin() ? rollText(x, true) : marketText(x);
  function rollText(x, priv) {
    const band = NC.BANDS[x.b] ? NC.BANDS[x.b].nombre : x.b;
    const tot = x.tot != null ? x.tot : (x.e - x.n);
    let s = 'Tirada ' + x.n + (x.n === 1 ? ' (pifia)' : x.n === 60 ? ' (crítico)' : (tot ? ' ' + sign(tot) : '')) + ' = ' + x.e + ' · ' + band + ' ' + NC.intensity(x.e);
    if (priv && x.ev) s += ' · ' + (NC.EVENTS[x.ev] || x.ev);
    else if (x.ev && PUBLIC_EV.has(x.ev)) s += ' · ' + NC.EVENTS[x.ev];
    return s;
  }
  function cycleHTML(e) {
    if (showPhases()) {
      const segs = [['acum', 'Acumulación', 'Acum.'], ['alza', 'Alza', 'Alza'], ['dist', 'Distribución', 'Dist.'], ['baja', 'Baja', 'Baja']];
      let cap = 'Fase: ' + NC.PHASES[e.phase].nombre + ' · lleva ' + (e.pw || 0) + ' sem.';
      if (isAdmin()) { cap += ' · modificador al d60 ' + sign(NC.phaseMod(e)); if (e.pend) cap += ' · próxima semana ' + sign(e.pend) + ' (' + e.pendWhy + ')'; }
      if (e.phase === 'acum' || e.phase === 'dist') cap += ' · rango ' + NC.num0(e.rlo) + '–' + NC.num0(e.rhi);
      return '<div class="cycle">' + segs.map(s => '<span class="k-' + s[0] + (e.phase === s[0] ? ' on' : '') + '"><span class="lg">' + s[1] + '</span><span class="sh2">' + s[2] + '</span></span>').join('') + '</div><p class="cap">' + esc(cap) + (isAdmin() && !S.market.cfg.showPhase ? ' · los jugadores no ven la fase' : '') + '</p>';
    }
    const p = pubPhase(e.phase);
    const segs = [['baja', 'Bajista'], ['rango', 'Rango'], ['alza', 'Alcista']];
    return '<div class="cycle">' + segs.map(s => '<span class="k-' + s[0] + (p === s[0] ? ' on' : '') + '">' + s[1] + '</span>').join('') + '</div><p class="cap">Lectura del mercado según N54. ' + (e.level >= e.peak - 0.005 ? 'Está en su máximo histórico.' : 'A ' + NC.pctAbs(1 - e.level / e.peak) + ' de su máximo histórico.') + '</p>';
  }

  /* ================= cabecera, cinta, pestañas ================= */
  function renderChrome() {
    const m = S.market;
    let who = '';
    const id = myAccId();
    if (m && id) who += '<span class="chip">' + esc(accName(id, S.accounts[id])) + ' · <span class="num">' + esc(NC.money(NC.totalValue(S.accounts[id], m))) + '</span></span>';
    if (S.me.owner) who += S.asPlayer ? '<button class="chip" data-act="as-player">Viendo como jugador</button>' : '<span class="chip mn">Mano Negra</span>';
    if (S.me.id) who += '<button class="chip out" data-act="logout" title="Salir (sesión de ' + esc(S.me.name || S.me.id) + ')" aria-label="Salir: cerrar la sesión de ' + esc(S.me.name || S.me.id) + '">' + icon('salir') + '<span class="lbl">Salir</span></button>';
    $('#who').innerHTML = who;
    let ban = '';
    if (S.mode === 'demo') ban = '<div class="banner">Modo demo: esta copia no está conectada a Firebase. Los datos quedan solo en este navegador.</div>';
    if (S.asPlayer) ban += '<div class="banner">Estás viendo la bolsa como un jugador. <button class="btn sm" data-act="as-player">Volver a la Mano Negra</button></div>';
    $('#banner').innerHTML = ban;
    const nd = $('#netdir'); if (nd) nd.textContent = 'NETDIR://BOLSA.NC/' + (S.mode === 'login' ? 'ACCESO' : (TABS.find(t => t[0] === S.tab) || TABS[0])[1].toUpperCase().replace(/ /g, '_'));
    if (m && !NC.isLegacy(m)) {
      const items = m.order.filter(k => m.corps[k] && !m.corps[k].off).map(k => { const c = m.corps[k], r = weekChange(c); return '<span><b>' + esc(c.tk) + '</b>' + esc(NC.num2(c.price)) + ' <span class="' + cls(r) + '">' + esc(NC.pct(r)) + '</span></span>'; });
      const ix = NC.EX_IDS.map(i => { const s = lastSum(); const r = s ? s[i].R : 0; return '<span><b>' + NC.EXCHANGES[i].idx + '</b>' + esc(NC.num2(m.ex[i].level)) + ' <span class="' + cls(r) + '">' + esc(NC.pct(r)) + '</span></span>'; });
      const line = ix.concat(items).join('');
      $('#tape').innerHTML = '<div class="tape-in">' + line + line + '</div>';
    } else $('#tape').innerHTML = '';
    const tabs = (S.mode === 'shared' || S.mode === 'demo') ? TABS.filter(t => t[0] !== 'mano-negra' || S.me.owner) : [];
    $('#tabs').hidden = !tabs.length;
    $('#tabs').innerHTML = tabs.map(t => '<a href="#' + t[0] + '"' + (t[0] === 'mano-negra' ? ' class="mn"' : '') + (S.tab === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[0]) + '<span>' + t[1] + '</span></a>').join('');
  }

  /* ================= vistas ================= */
  /* ---- noticiero en voz alta (usa la voz del celular, no pide micrófono) ---- */
  const TTS = { on: false };
  const canSpeak = () => typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
  function pickVoice() {
    const vs = speechSynthesis.getVoices() || [];
    return vs.find(v => /^es[-_]AR/i.test(v.lang)) || vs.find(v => /^es[-_](419|US|MX|CO|CL|UY)/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
  }
  function stopTTS() { if (TTS.on && canSpeak()) speechSynthesis.cancel(); TTS.on = false; }
  function speakNews() {
    if (!canSpeak()) return;
    if (TTS.on) { stopTTS(); render(); return; }
    const d = S.weekDoc, nw = d && d.news; if (!nw) return;
    const clean = t => String(t || '').replace(/−/g, '-').replace(/ · /g, '. ').replace(/«|»/g, '').trim();
    const parts = [nw.intro].concat((nw.items || []).map(it => clean(it.title) + '. ' + clean(it.body)));
    if ((nw.street || []).length) parts.push('Impacto en la calle, con ' + NC.News.CRONISTA + '. ' + nw.street.map(s => clean(s.text)).join(' '));
    parts.push(nw.outro, nw.sponsor);
    const v = pickVoice();
    speechSynthesis.cancel();
    const list = parts.map(clean).filter(Boolean);
    list.forEach((t, i) => {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = v ? v.lang : 'es-AR'; if (v) u.voice = v; u.rate = 1.02;
      if (i === list.length - 1) u.onend = () => { TTS.on = false; if (S.tab === 'noticiero') render(); };
      speechSynthesis.speak(u);
    });
    TTS.on = true; render();
  }

  /* ---- modo tele: pantalla completa para la tele o el proyector ---- */
  let teleT = null, wake = null;
  function teleTick() {
    clearInterval(teleT); teleT = null;
    if (S.tab !== 'tele') { if (wake) { try { wake.release(); } catch (e) { } wake = null; } return; }
    teleT = setInterval(() => { if (S.tab !== 'tele') return teleTick(); S.teleI = (S.teleI || 0) + 1; const el = $('#tele-news'); if (el) el.outerHTML = teleNews(); }, 12000);
    if (!wake && navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { wake = w; }).catch(() => { });
  }
  function teleNews() {
    const d = S.weekDoc, nw = d && d.n === S.market.week ? d.news : null;
    if (!nw) return '<section id="tele-news" class="tele-news"><p class="sub">Sintonizando N54…</p></section>';
    const slides = [{ tag: 'N54 · Bolsa al Rojo Vivo', title: 'Con ' + NC.News.ANCLA, body: nw.intro }].concat((nw.items || []).map(it => ({ tag: it.tag, title: it.title, body: it.body })));
    const s = slides[(S.teleI || 0) % slides.length];
    return '<section id="tele-news" class="tele-news"><div class="tag">' + esc(s.tag) + '</div><h2>' + esc(s.title) + '</h2><p>' + esc(s.body) + '</p><small class="sub">' + (((S.teleI || 0) % slides.length) + 1) + ' de ' + slides.length + '</small></section>';
  }
  /* Si las corpos no entran en pantalla, la lista baja sola, despacio y en loop. */
  function teleRoll() {
    const box = $('.tele-list'), roll = $('.tl-roll'); if (!box || !roll) return;
    requestAnimationFrame(() => {
      const one = roll.scrollHeight / 2, fits = one <= box.clientHeight;
      roll.classList.toggle('on', !fits); box.classList.toggle('fit', fits);
      roll.style.animationDuration = Math.max(20, Number(roll.style.getPropertyValue('--n')) * 3) + 's';
    });
  }
  function viewTele() {
    const m = S.market, s = lastSum();
    if (S.weekN !== m.week) selectWeek(m.week);
    let h = '<div class="tele-top"><div><b>Bolsa de Night City</b><span>Semana ' + m.week + ' · ' + esc(NC.fechaLarga(NC.weekDate(m.start, m.week))) + '</span></div><a class="btn sm ghost" href="#mercado">Salir</a></div>';
    h += '<div class="tele-ix">' + NC.EX_IDS.map(id => { const e = m.ex[id], X = NC.EXCHANGES[id], R = s && s[id] ? s[id].R : 0; return '<div class="ix"><span class="ix-n">' + esc(X.idx) + '</span><span class="ix-x">' + esc(X.nombre) + '</span><b class="num">' + esc(NC.num2(e.level)) + '</b><span class="chg ' + cls(R) + '">' + esc(NC.pct(R)) + '</span></div>'; }).join('') + '</div>';
    const rows = m.order.filter(k => m.corps[k] && !m.corps[k].off).map(k => { const c = m.corps[k]; return { c, r: weekChange(c) }; }).sort((a, b) => b.r - a.r);
    const list = rows.map(z => '<div class="tl"><span class="tk">' + emblem(z.c, 22) + esc(z.c.short) + '</span><b class="num">' + esc(NC.money(z.c.price)) + '</b><span class="chg ' + cls(z.r) + '">' + esc(NC.pct(z.r)) + '</span></div>').join('');
    /* la lista va dos veces seguidas: así el desplazamiento da la vuelta sin saltos */
    h += '<div class="tele-body">' + teleNews() + '<section class="tele-list" aria-label="Cotizaciones de todas las corpos"><div class="tl-roll" style="--n:' + rows.length + '">' + list + '<div class="tl-dup" aria-hidden="true">' + list + '</div></div></section></div>';
    const tick = rows.map(z => '<span>' + esc(z.c.tk) + ' <b>' + esc(NC.num2(z.c.price)) + '</b> <i class="' + cls(z.r) + '">' + esc(NC.pct(z.r)) + '</i></span>').join('');
    h += '<div class="tele-tape" aria-hidden="true"><div>' + tick + tick + '</div></div>';
    return h;
  }

  /* ---- instalar en el celular y avisos ---- */
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.installEv = e; const el = $('#phone-panel'); if (el) el.outerHTML = phonePanel(); });
  window.addEventListener('appinstalled', () => { S.installEv = null; toast('Listo: la bolsa quedó instalada.'); });
  function phonePanel() {
    let inst;
    if (standalone()) inst = '<p class="sub">Ya la tenés instalada.</p>';
    else if (S.installEv) inst = '<p class="sub">Queda un ícono en tu pantalla de inicio y abre como una app.</p><div class="btns"><button class="btn red" data-act="install">Instalar la bolsa</button></div>';
    else if (isIOS()) inst = '<p class="sub">En iPhone, abrila en Safari, tocá el botón Compartir y después «Agregar a inicio».</p>';
    else inst = '<p class="sub">Desde el menú del navegador: «Instalar app» o «Agregar a la pantalla de inicio».</p>';
    let notif;
    if (!('Notification' in window)) notif = '<p class="hint">' + (isIOS() ? 'En iPhone, los avisos funcionan solo si la instalás en la pantalla de inicio.' : 'Este navegador no muestra avisos.') + '</p>';
    else if (Notification.permission === 'granted') notif = '<p class="hint">Avisos activados: te avisa cuando sale el noticiero mientras la app está abierta, aunque estés en otra pestaña.</p>';
    else if (Notification.permission === 'denied') notif = '<p class="hint">Bloqueaste los avisos para esta página. Se vuelven a activar desde los permisos del navegador.</p>';
    else notif = '<div class="btns"><button class="btn" data-act="notif">Activar avisos</button></div><p class="hint">Te avisa cuando sale el noticiero mientras la app está abierta, aunque estés en otra pestaña.</p>';
    return '<div class="panel" id="phone-panel"><h2 class="h3" style="margin-top:0">En tu celular</h2>' + inst + notif + '</div>';
  }
  let unseen = 0;
  function setUnseen(n) {
    unseen = n;
    document.title = (n ? '(' + n + ') ' : '') + 'Bolsa de Night City';
    try { if (n && navigator.setAppBadge) navigator.setAppBadge(n); else if (!n && navigator.clearAppBadge) navigator.clearAppBadge(); } catch (e) { }
  }
  function notify(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
    const opts = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'bolsa' };
    if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(title, opts)).catch(() => { });
    else { try { new Notification(title, opts); } catch (e) { } }
  }
  function onNewWeek(n) {
    if (S.busy) return;   // la que publicó fue esta misma pantalla
    toast('Salió el noticiero de la semana ' + n + '.');
    if (S.tab !== 'noticiero' || document.hidden) setUnseen(unseen + 1);
    notify('Bolsa de Night City', 'Salió el noticiero de la semana ' + n + '. Lola ya está al aire.');
  }

  /* ---- resumen de lo que pasó desde la última visita (se guarda en este navegador) ---- */
  const seenKey = () => 'ncx-seen-' + (myAccId() || S.me.id || 'anon');
  function getSeen() { try { return JSON.parse(localStorage.getItem(seenKey()) || 'null'); } catch (e) { return null; } }
  function markSeen() {
    const id = myAccId(), a = id && S.accounts[id];
    try { localStorage.setItem(seenKey(), JSON.stringify({ w: S.market.week, v: a ? NC.totalValue(a, S.market) : null, t: Date.now() })); } catch (e) { }
  }
  const priceAgo = (c, k) => c.hist && c.hist.length > k ? c.hist[c.hist.length - 1 - k] : null;
  function sinceCard() {
    const m = S.market, seen = getSeen();
    if (!m.week) return '';
    if (!seen) { markSeen(); return ''; }
    const wk = m.week - (seen.w || 0);
    if (wk <= 0) return '';
    const id = myAccId(), a = id && S.accounts[id];
    if (a && seen.v == null) { seen.v = NC.totalValue(a, m); try { localStorage.setItem(seenKey(), JSON.stringify(seen)); } catch (e) { } }
    const li = [];
    li.push('<li>Pasaron <b>' + wk + (wk === 1 ? ' semana' : ' semanas') + '</b>: hay noticiero nuevo. <a href="#noticiero">Leerlo</a></li>');
    if (a && seen.v != null) {
      const v = NC.totalValue(a, m), dv = v - seen.v, r = seen.v ? dv / seen.v : 0;
      li.push('<li>Tu cuenta ' + (dv >= 0 ? 'ganó' : 'perdió') + ' <b class="' + cls(dv) + '">' + esc(NC.money(Math.abs(dv))) + '</b> (' + esc(NC.pct(r)) + '): ahora vale ' + esc(NC.money(v)) + '.</li>');
      const mine = Object.keys(a.pos || {}).filter(k => a.pos[k] && a.pos[k].q > 0 && m.corps[k]).map(k => { const c = m.corps[k], p0 = priceAgo(c, wk); return { c, r: p0 ? c.price / p0 - 1 : 0 }; }).sort((x, y) => Math.abs(y.r) - Math.abs(x.r));
      if (mine.length && mine[0].r) li.push('<li>De lo tuyo, lo que más se movió fue <b>' + esc(mine[0].c.short) + '</b>: <span class="' + cls(mine[0].r) + '">' + esc(NC.pct(mine[0].r)) + '</span>.</li>');
      const since = (a.log || []).filter(l => l.w >= (seen.w || 0) && l.w <= m.week);
      const div = since.filter(l => l.k === 'D').reduce((x, l) => x + (l.ed || 0), 0);
      if (div > 0) li.push('<li>Cobraste <b class="up">' + esc(NC.money(div)) + '</b> de dividendos.</li>');
      const auto = since.filter(l => l.auto).length;
      if (auto) li.push('<li>Se ' + (auto === 1 ? 'ejecutó 1 orden automática' : 'ejecutaron ' + auto + ' órdenes automáticas') + '.</li>');
      if (since.some(l => l.k === 'M')) li.push('<li class="down">Pasaron los cobradores del fixer por tu cuenta.</li>');
      if (since.some(l => l.k === 'Q')) li.push('<li class="down">Quebró una corpo en la que tenías acciones.</li>');
      if (a.play && a.play.w === m.week && a.play.st) li.push('<li>Tu jugada de la semana ' + m.week + (a.play.st === 'ok' ? ' se aplicó.' : a.play.st === 'no' ? ' fue rechazada por la Mano Negra.' : ' no llegó a aprobarse.') + '</li>');
    }
    const all = m.order.filter(k => m.corps[k] && !m.corps[k].off).map(k => { const c = m.corps[k], p0 = priceAgo(c, wk); return { c, r: p0 ? c.price / p0 - 1 : 0 }; }).sort((x, y) => y.r - x.r);
    if (all.length > 1) li.push('<li>En el mercado: la que más subió fue <b>' + esc(all[0].c.short) + '</b> (<span class="up">' + esc(NC.pct(all[0].r)) + '</span>) y la que más cayó, <b>' + esc(all[all.length - 1].c.short) + '</b> (<span class="' + cls(all[all.length - 1].r) + '">' + esc(NC.pct(all[all.length - 1].r)) + '</span>).</li>');
    return '<section class="since"><h2 class="h3">Desde tu última visita</h2><ul>' + li.join('') + '</ul><div class="btns"><button class="btn sm" data-act="seen">Entendido</button></div></section>';
  }

  /* ---- títulos del ranking ---- */
  function rankTitles(ids, m) {
    const t = {}; ids.forEach(id => { t[id] = []; });
    if (ids.length < 2) return t;
    const wkr = id => { const vh = vhOf(S.accounts[id]); return vh.length > 1 && vh[vh.length - 2][1] ? vh[vh.length - 1][1] / vh[vh.length - 2][1] - 1 : 0; };
    t[ids[0]].push('Lobo de Charter Hill');
    t[ids[ids.length - 1]].push('Fundido de Heywood');
    const byWk = ids.slice().sort((a, b) => wkr(b) - wkr(a));
    if (wkr(byWk[0]) > 0.005) t[byWk[0]].push('Racha caliente');
    if (wkr(byWk[byWk.length - 1]) < -0.005) t[byWk[byWk.length - 1]].push('Sangrando');
    for (const id of ids) {
      const a = S.accounts[id], tot = NC.totalValue(a, m), npos = Object.keys(a.pos || {}).filter(k => a.pos[k] && a.pos[k].q > 0 && m.corps[k]).length;
      if (tot > 0 && a.ed / tot > 0.9) t[id].push('Colchón de eddies');
      if (npos >= 5) t[id].push('Cartera de corpo');
    }
    return t;
  }

  function intelBanner() {
    const id = myAccId(), a = id && S.accounts[id];
    if (!a) return '';
    const w = S.market.week + 1;
    return (a.intel && a.intel.w === w && a.intel.text ? '<p class="intel">' + esc(a.intel.text) + '</p>' : '');
  }
  function viewMercado() {
    const m = S.market, s = lastSum();
    const date = NC.fechaLarga(NC.weekDate(m.start, m.week));
    let h = '<div class="mk-head"><div><h1 class="h1">Semana ' + m.week + ' · ' + esc(date) + '</h1>' +
      '<p class="sub">Cuatro bolsas que se mueven cada semana. Comprás y vendés a precio de mercado.</p>' + intelBanner() + '</div>' +
      '<div class="mk-tools"><a class="btn sm ghost" href="#tele">Modo tele</a><span class="status"><span class="dot' + (m.cfg.open ? '' : ' off') + '"></span>' + (m.cfg.open ? 'Mercado abierto' : 'Mercado cerrado por la Mano Negra') + '</span>' + granToggle() + '</div></div>';
    h += '<nav class="ixstrip" aria-label="Índices">' + NC.EX_IDS.map(id => {
      const e = m.ex[id], X = NC.EXCHANGES[id], R = s && s[id] ? s[id].R : 0;
      return '<a class="ix" href="#bn-' + id + '" data-act="ix-go" data-id="' + id + '"><span class="ix-n">' + esc(X.idx) + '</span><span class="ix-x">' + esc(X.nombre) + '</span><b class="num">' + esc(NC.num2(e.level)) + '</b><span class="chg ' + cls(R) + '">' + esc(NC.pct(R)) + '</span></a>';
    }).join('') + '</nav>';
    h = sinceCard() + h;
    h += '<div class="boards">' + NC.EX_IDS.map(board).join('') + '</div>';
    return h;
  }
  function board(id) {
    const m = S.market, e = m.ex[id], X = NC.EXCHANGES[id], s = lastSum(), x = s ? s[id] : null;
    const R = x ? x.R : 0;
    let h = '<section class="board" id="bn-' + id + '" aria-labelledby="bt-' + id + '"><div class="vlabel" aria-hidden="true"><span>' + esc(X.idx) + '</span><span class="slash">//////////</span><span>' + esc(X.ciudad) + '</span></div>';
    h += '<header class="bh"><div><h2 class="bname" id="bt-' + id + '">' + X.nombre + '</h2><div class="bidx">' + X.idx + ' · ' + X.ciudad + ' · ' + corpsOf(id).length + (corpsOf(id).length === 1 ? ' corpo' : ' corpos') + '</div></div>' + (x && isAdmin() ? die(x.n, x.e, x.b) : '') + '</header>';
    h += '<div class="blevel"><span class="big num">' + esc(NC.num2(e.level)) + '</span><span class="chg ' + cls(R) + '">' + esc(NC.pct(R)) + '</span></div>';
    h += '<div class="bmeta">' + (x ? esc(weekText(x)) : 'Todavía no cerró ninguna semana') + ' · Índice del pánico ' + e.vix + '</div>';
    h += cycleHTML(e);
    h += fig('ex-' + id, exSpec(id, false)) + legendHTML();
    h += '<ul class="clist">' + corpsOf(id).map(row).join('') + '</ul></section>';
    return h;
  }
  function row(k) {
    const c = S.market.corps[k], r = weekChange(c);
    return '<li><button class="crow" data-act="sheet" data-id="' + esc(k) + '">' + emblem(c, 36) +
      '<span class="cn"><b>' + esc(c.short) + '</b><small>' + esc(c.tk) + (c.off ? ' · suspendida' : '') + (c.special === 'trauma' ? ' · defensiva' : '') + '</small></span>' +
      spark((c.hist || []).slice(-12), r >= 0) + '<span class="cp num">' + esc(NC.num2(c.price)) + '</span><span class="chg ' + cls(r) + '">' + esc(NC.pct(r)) + '</span></button></li>';
  }

  function viewNoticiero() {
    const m = S.market;
    if (!m.week) return '<div class="empty"><h1 class="h1">Todavía no hubo noticieros</h1><p>La Mano Negra tiene que tirar la primera semana.</p></div>';
    const n = S.weekN || m.week;
    let nav = '<div class="weeknav"><button class="btn sm" data-act="wk-prev" ' + (n <= 1 ? 'disabled' : '') + ' aria-label="Semana anterior">‹</button>' +
      '<select id="wk-sel" aria-label="Elegir semana">' + Array.from({ length: m.week }, (_, i) => m.week - i).map(w => '<option value="' + w + '"' + (w === n ? ' selected' : '') + '>Semana ' + w + ' · ' + esc(NC.fechaCorta(NC.weekDate(m.start, w))) + '</option>').join('') + '</select>' +
      '<button class="btn sm" data-act="wk-next" ' + (n >= m.week ? 'disabled' : '') + ' aria-label="Semana siguiente">›</button></div>';
    const d = S.weekDoc;
    if (!S.weekLoaded) return nav + loadingHTML('Sintonizando N54…');
    if (!d) return nav + '<div class="empty">No se encontró el noticiero de esta semana.</div>';
    const nw = d.news || {};
    let h = nav + '<article class="news"><div class="onair"><span class="live">EN VIVO</span>N54 · Bolsa al Rojo Vivo · con ' + esc(NC.News.ANCLA) + '</div>' +
      (canSpeak() ? '<div class="btns" style="margin:4px 0 0"><button class="btn sm' + (TTS.on ? ' red' : '') + '" data-act="tts" aria-pressed="' + TTS.on + '">' + (TTS.on ? 'Detener' : 'Escuchar el noticiero') + '</button></div>' : '');
    h += '<h1 class="h1">Semana ' + d.n + ' · ' + esc(NC.fechaLarga(d.date)) + '</h1>';
    h += '<p class="intro">' + esc(nw.intro) + '</p>';
    h += '<div class="rolls">' + NC.EX_IDS.map(id => { const x = d.ex[id]; return x && NC.EXCHANGES[id] ? '<div class="rollc">' + (isAdmin() ? die(x.n, x.e, x.b) : '') + '<p><b>' + NC.EXCHANGES[id].idx + ' <span class="' + cls(x.R) + '">' + esc(NC.pct(x.R)) + '</span></b><br><span class="sub">' + esc(NC.EXCHANGES[id].nombre) + '</span><br>' + esc(weekText(x)) + '</p></div>' : ''; }).join('') + '</div>';
    for (const it of nw.items || []) {
      const c = it.id && m.corps[it.id];
      h += '<section class="item' + (it.k === 'tec' ? ' tec' : '') + '"><div class="tag">' + (c && it.k !== 'tec' ? emblem(c, 22) : '') + esc(it.tag) + '</div><h3>' + esc(it.title) + '</h3><p>' + esc(it.body) + '</p></section>';
    }
    if ((nw.street || []).length) h += '<section class="street"><h2>Impacto en la calle</h2><p class="by">Con ' + esc(NC.News.CRONISTA) + ', desde la vereda</p><ul>' + nw.street.map(s => '<li><p>' + esc(s.text) + '</p><p class="fx">Para la mesa: ' + esc(s.fx) + '</p></li>').join('') + '</ul></section>';
    if (isAdmin() && S.gmWeek && (S.gmWeek.hooks || []).length) h += '<section class="hooks"><h2>Ganchos para la mesa</h2><p class="sub">Solo los ve la Mano Negra.</p><ul>' + S.gmWeek.hooks.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></section>';
    h += '<p class="outro">' + esc(nw.outro) + '</p><p class="sponsor">' + esc(nw.sponsor) + '</p>';
    h += '<h2 class="h2" style="margin-top:22px">Cómo cerró cada corpo</h2><div class="scroll"><table class="tbl stack"><thead><tr><th>Corpo</th><th>Bolsa</th>' + (isAdmin() ? '<th class="r">Tirada</th>' : '') + '<th class="r">Variación</th><th class="r">Cierre</th></tr></thead><tbody>';
    const ids = Object.keys(d.corps || {}).sort((a, b) => d.corps[b].r - d.corps[a].r);
    for (const k of ids) { const o = d.corps[k], c = m.corps[k]; h += '<tr><td data-l="Corpo"><span class="tk">' + (c ? emblem(c, 22) : '') + esc(c ? c.short : k) + '</span></td><td data-l="Bolsa">' + esc(c && NC.EXCHANGES[c.ex] ? NC.EXCHANGES[c.ex].idx : '') + '</td>' + (isAdmin() ? '<td class="r" data-l="Tirada">' + o.n + '</td>' : '') + '<td class="r ' + cls(o.r) + '" data-l="Variación">' + esc(NC.pct(o.r)) + '</td><td class="r num" data-l="Cierre">' + esc(NC.money(o.price)) + '</td></tr>'; }
    h += '</tbody></table></div>';
    if (d.edited) h += '<p class="hint">Esta semana tiene ajustes manuales de la Mano Negra.</p>';
    return h + '</article>';
  }

  function viewCuenta() {
    const m = S.market, id = myAccId();
    if (!id) return noAccount();
    const a = S.accounts[id], own = id === S.me.id;
    const hv = NC.holdingsValue(a, m), tot = NC.totalValue(a, m);
    let basis = 0;
    for (const k in a.pos || {}) if (a.pos[k] && a.pos[k].q > 0 && m.corps[k]) basis += a.pos[k].c || 0;
    const pl = hv - basis;
    const vh = vhOf(a);
    const wk = vh.length > 1 && vh[vh.length - 2][1] ? vh[vh.length - 1][1] / vh[vh.length - 2][1] - 1 : 0;
    let h = '<h1 class="h1">' + esc(accName(id, a)) + '</h1><p class="sub">' + (own ? 'Tu cuenta de inversor.' : 'Cuenta manual que seguís desde este navegador. La Mano Negra opera por vos.') + '</p>';
    h += '<div class="kpis"><div class="kpi main"><small>Valor total</small><b class="num">' + esc(NC.money(tot)) + '</b></div>' +
      '<div class="kpi"><small>Ed líquido</small><b class="num">' + esc(NC.money(a.ed)) + '</b></div>' +
      (a.loan ? '<div class="kpi"><small>Deuda</small><b class="num down">' + esc(NC.money(a.loan)) + '</b></div>' : '') +
      '<div class="kpi"><small>En acciones</small><b class="num">' + esc(NC.money(hv)) + '</b></div>' +
      '<div class="kpi"><small>Ganancia no realizada</small><b class="num ' + cls(pl) + '">' + esc((pl > 0 ? '+' : pl < 0 ? '−' : '') + NC.money(Math.abs(pl))) + '</b></div>' +
      '<div class="kpi"><small>Última semana</small><b class="' + cls(wk) + '">' + esc(NC.pct(wk)) + '</b></div></div>';
    if (vh.length > 1) h += '<div class="panel"><div class="ph"><h2 class="h3">Valor de la cuenta ' + granWord() + '</h2>' + granToggle() + '</div>' + fig('acc', accSpec(vh), 'small') + '</div>';
    const pos = Object.keys(a.pos || {}).filter(k => a.pos[k] && a.pos[k].q > 0 && m.corps[k]);
    h += '<div class="panel"><h2 class="h3" style="margin-top:0">Cartera</h2>';
    if (!pos.length) h += '<p class="sub">No tenés acciones. Andá al Mercado y tocá una corpo para comprar.</p>';
    else {
      h += '<div class="scroll"><table class="tbl stack"><thead><tr><th>Corpo</th><th class="r">Títulos</th><th class="r">Costo prom.</th><th class="r">Precio</th><th class="r">Valor</th><th class="r">Resultado</th><th></th></tr></thead><tbody>';
      for (const k of pos) {
        const c = m.corps[k], p = a.pos[k], avg = p.c / p.q, val = p.q * c.price, r = val / p.c - 1;
        h += '<tr><td data-l="Corpo"><span class="tk">' + emblem(c, 24) + esc(c.short) + '</span></td><td class="r num" data-l="Títulos">' + NC.num0(p.q) + '</td><td class="r num" data-l="Costo prom.">' + esc(NC.num2(avg)) + '</td><td class="r num" data-l="Precio">' + esc(NC.num2(c.price)) + '</td><td class="r num" data-l="Valor">' + esc(NC.money(val)) + '</td><td class="r ' + cls(r) + '" data-l="Resultado">' + esc(NC.pct(r)) + '</td><td class="r" data-l=""><button class="btn sm" data-act="sheet" data-id="' + esc(k) + '">Operar</button></td></tr>';
      }
      h += '</tbody></table></div>';
    }
    h += '</div>';
    if (own) h += bankPanel(a) + playPanel(id, a) + ordersPanel(a) + loanPanel(a);
    h += phonePanel();
    if (own) h += '<div class="panel"><h2 class="h3" style="margin-top:0">Alias</h2><form id="f-alias" class="inline"><input type="text" id="al-in" maxlength="32" value="' + esc(a.alias || '') + '" aria-label="Alias"><button class="btn" type="submit">Guardar</button></form></div>';
    else h += '<div class="btns"><button class="btn ghost" data-act="unfollow">Dejar de seguir esta cuenta</button></div>';
    h += logHTML(a);
    h += '<div class="btns" style="justify-content:flex-end"><button class="btn ghost sm" data-act="logout">Cerrar sesión de ' + esc(S.me.name || S.me.id || '') + '</button></div>';
    return h;
  }
  function logHTML(a) {
    const log = (a.log || []).slice(0, 25);
    if (!log.length) return '';
    let h = '<div class="panel"><h2 class="h3" style="margin-top:0">Movimientos</h2><div class="scroll"><table class="tbl stack"><thead><tr><th>Sem.</th><th>Operación</th><th>Corpo</th><th class="r">Títulos</th><th class="r">Precio</th><th class="r">Ed</th></tr></thead><tbody>';
    for (const l of log) {
      const c = l.id && S.market.corps[l.id];
      h += '<tr><td data-l="Semana">' + (l.w != null ? l.w : '') + '</td><td data-l="Operación">' + esc(LOGK[l.k] || l.k) + (l.by ? ' <span class="pill mn">Mano Negra</span>' : '') + (l.auto ? ' <span class="pill">automática</span>' : '') + (l.note && /[AMZEW]/.test(l.k) ? '<br><small class="sub">' + esc(l.note) + '</small>' : '') + '</td><td data-l="Corpo">' + esc(c ? c.tk : (l.id || '')) + '</td><td class="r num" data-l="Títulos">' + (l.q != null ? esc(sign(l.k === 'V' ? -l.q : l.q)) : '') + '</td><td class="r num" data-l="Precio">' + (l.p != null ? esc(NC.num2(l.p)) : '') + '</td><td class="r num ' + cls(l.ed || 0) + '" data-l="Ed">' + (l.ed != null ? esc((l.ed > 0 ? '+' : l.ed < 0 ? '−' : '') + NC.num2(Math.abs(l.ed))) : '') + '</td></tr>';
    }
    return h + '</tbody></table></div></div>';
  }
  function noAccount() {
    const manual = Object.keys(S.accounts).filter(k => !S.accounts[k].owner);
    let h = '<div class="gate"><h1 class="h1">Abrí tu cuenta en la bolsa</h1>';
    if (S.me.id) {
      h += '<p>Elegí un alias de edgerunner. Arrancás con ' + esc(NC.money(S.market.cfg.startEd)) + ' que después la Mano Negra puede ajustar.</p>' +
        '<form id="f-acc" class="panel" style="text-align:left"><label class="f" for="acc-alias">Alias</label><input type="text" id="acc-alias" maxlength="32" placeholder="Por ejemplo: Chispa" value="' + esc(S.me.name || '') + '" required>' +
        '<div class="btns"><button class="btn red" type="submit"' + (S.busy ? ' disabled' : '') + '>Abrir cuenta</button></div>' + (S.accErr ? '<p class="err">' + esc(S.accErr) + '</p>' : '') + '</form>';
    }
    if (manual.length) h += '<div class="panel" style="text-align:left"><label class="f" for="follow-sel">Seguir una cuenta manual (la opera la Mano Negra)</label><select id="follow-sel"><option value="">Elegí una cuenta…</option>' + manual.map(k => '<option value="' + esc(k) + '">' + esc(accName(k, S.accounts[k])) + '</option>').join('') + '</select></div>';
    return h + '</div>' + (S.me.id ? '<div style="max-width:560px;margin:0 auto">' + phonePanel() + '</div>' : '');
  }

  function viewHistorial() {
    const m = S.market, all = S.histAll, mes = S.gran === 'mes';
    let h = '<div class="mk-head"><div><h1 class="h1">Historial de la bolsa</h1><p class="sub">' + m.week + ' semanas publicadas. Tocá una semana para ver su noticiero.</p></div>' +
      '<div class="mk-tools">' + granToggle() + '<button class="btn sm" data-act="hist-all">' + (all ? (mes ? 'Ver últimos 24 meses' : 'Ver últimas 26 semanas') : 'Ver toda la historia') + '</button></div></div>';
    h += '<div class="boards">' + NC.EX_IDS.map(id => '<section class="board"><div class="vlabel" aria-hidden="true"><span>' + esc(NC.EXCHANGES[id].idx) + '</span><span class="slash">//////////</span><span>' + esc(NC.EXCHANGES[id].ciudad) + '</span></div><header class="bh"><div><h2 class="bname">' + NC.EXCHANGES[id].idx + '</h2><div class="bidx">' + NC.EXCHANGES[id].nombre + ' · ' + esc(NC.num2(m.ex[id].level)) + ' puntos · máximo ' + esc(NC.num2(m.ex[id].peak)) + '</div></div></header>' + fig('h-' + id, exSpec(id, all), 'tall') + legendHTML() + '<div style="height:12px"></div></section>').join('') + '</div>';
    const k = S.histCorp && m.corps[S.histCorp] ? S.histCorp : m.order[0];
    if (k) {
      const c = m.corps[k], first = c.hist[0], chg = first ? c.price / first - 1 : 0;
      h += '<div class="panel" style="margin-top:18px"><div class="mk-head" style="margin:0"><label class="f" for="hc-sel" style="margin:0">Precio de una corpo</label><select id="hc-sel" style="max-width:320px">' + m.order.filter(x => m.corps[x]).map(x => '<option value="' + esc(x) + '"' + (x === k ? ' selected' : '') + '>' + esc(m.corps[x].tk + ' · ' + m.corps[x].short) + '</option>').join('') + '</select></div>' +
        '<p class="sub">' + esc(c.short) + ': ' + esc(NC.money(c.price)) + ' · desde que cotiza <span class="' + cls(chg) + '">' + esc(NC.pct(chg)) + '</span></p>' + fig('hc', corpSpec(k, all), 'tall') + '</div>';
    }
    if (!m.sum.length) return h;
    const adm = isAdmin(), pv = showPhases();
    h += '<div class="panel"><h2 class="h3" style="margin-top:0">Semana por semana</h2><div class="scroll"><table class="tbl stack hist"><thead><tr><th>Semana</th>' + NC.EX_IDS.map(id => '<th>' + NC.EXCHANGES[id].idx + '</th>').join('') + '</tr></thead><tbody>';
    for (let i = m.sum.length - 1; i >= 0; i--) {
      const s = m.sum[i];
      h += '<tr class="click" data-act="wk-open" data-id="' + s.w + '"><td data-l="Semana"><b>' + s.w + '</b> · ' + esc(NC.fechaCorta(s.d || NC.weekDate(m.start, s.w))) + '</td>';
      for (const id of NC.EX_IDS) {
        const x = s[id];
        if (!x) { h += '<td data-l="' + NC.EXCHANGES[id].idx + '"></td>'; continue; }
        const ph = pv ? NC.PHASES[x.f].nombre + (x.t !== x.f ? ' → ' + NC.PHASES[x.t].nombre : '') : phaseName(pubPhase(x.f));
        h += '<td data-l="' + NC.EXCHANGES[id].idx + '"><b class="' + cls(x.R) + '">' + esc(NC.pct(x.R)) + '</b> <span class="bd-' + x.b + '">' + (adm ? x.n + (x.e !== x.n ? '→' + x.e : '') + ' · ' : '') + esc(NC.BANDS[x.b].corto) + '</span><br><small class="sub">' + esc(ph + (adm && x.ev ? ' · ' + NC.EVENTS[x.ev] : '')) + '</small></td>';
      }
      h += '</tr>';
    }
    return h + '</tbody></table></div></div>';
  }

  function viewRanking() {
    const m = S.market;
    const ids = Object.keys(S.accounts).sort((a, b) => NC.totalValue(S.accounts[b], m) - NC.totalValue(S.accounts[a], m));
    let h = '<h1 class="h1">Ranking de inversores</h1><p class="sub">Valor total de cada cuenta a los precios de hoy.</p>';
    if (!ids.length) return h + '<div class="empty">Todavía nadie abrió una cuenta.</div>';
    const titles = rankTitles(ids, m);
    h += '<div class="panel" style="margin-top:12px"><div class="scroll"><table class="tbl stack"><thead><tr><th>#</th><th>Inversor</th><th class="r">Valor total</th><th class="r">Ed líquido</th><th class="r">En acciones</th><th class="r">Última semana</th></tr></thead><tbody>';
    ids.forEach((id, i) => {
      const a = S.accounts[id], tot = NC.totalValue(a, m), vh = vhOf(a);
      const wk = vh.length > 1 && vh[vh.length - 2][1] ? vh[vh.length - 1][1] / vh[vh.length - 2][1] - 1 : 0;
      const real = a.owner && S.names[a.owner];
      h += '<tr' + (id === myAccId() ? ' class="me"' : '') + '><td data-l="Puesto">' + (i + 1) + '</td><td data-l="Inversor"><div class="inv"><b>' + esc(accName(id, a)) + '</b>' + (real && real !== a.alias ? ' <small class="sub">' + esc(real) + '</small>' : '') + (!a.owner ? ' <span class="pill">manual</span>' : '') + (titles[id].length ? '<span class="titles">' + titles[id].map(x => '<span class="pill title">' + esc(x) + '</span>').join('') + '</span>' : '') + '</div></td><td class="r num" data-l="Valor total"><b>' + esc(NC.money(tot)) + '</b></td><td class="r num" data-l="Ed líquido">' + esc(NC.money(a.ed)) + '</td><td class="r num" data-l="En acciones">' + esc(NC.money(NC.holdingsValue(a, m))) + '</td><td class="r ' + cls(wk) + '" data-l="Última semana">' + esc(NC.pct(wk)) + '</td></tr>';
    });
    return h + '</tbody></table></div></div>';
  }

  /* ================= ficha de corpo y orden a mercado ================= */
  function renderSheet() {
    const el = $('#sheet');
    const m = S.market, k = S.sheet, c = m && k && m.corps[k];
    if (!c) { el.hidden = true; el.innerHTML = ''; return; }
    const r = weekChange(c), first = c.hist[0], since = first ? c.price / first - 1 : 0;
    const risk = c.special === 'trauma' ? 'Defensiva (regla Trauma Team)' : 'Beta ' + String(c.beta == null ? 1 : c.beta).replace('.', ',') + ' · volatilidad propia ' + Math.round((c.idio == null ? 0.07 : c.idio) * 100) + ' %';
    let h = '<div class="card" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="sh-h">' + emblem(c, 56) + '<div><h2 id="sh-t">' + esc(c.short) + '</h2><div class="sub">' + esc(c.tk + ' · ' + (NC.EXCHANGES[c.ex] ? NC.EXCHANGES[c.ex].nombre : '') + (c.off ? ' · cotización suspendida' : '')) + '</div></div><button class="btn sm ghost x" data-act="sheet-close" aria-label="Cerrar">' + icon('x') + '</button></div>';
    h += '<div class="blevel" style="padding:10px 0 0"><span class="big num">' + esc(NC.money(c.price)) + '</span><span class="chg ' + cls(r) + '">' + esc(NC.pct(r)) + ' en la semana</span></div><p class="sub">Desde que cotiza: <span class="' + cls(since) + '">' + esc(NC.pct(since)) + '</span></p>';
    h += '<div class="ph" style="margin-top:8px"><span class="sub">Precio ' + granWord() + '</span>' + granToggle() + '</div>' + fig('sheet-' + k, corpSpec(k, false), 'small');
    h += '<dl class="facts">' + [['Nombre', c.name], ['Rubro', NC.SECTORS[c.sector] || c.sector], ['Sede', c.sede], ['Funcionario jefe', c.jefe], ['Rostro', c.rostro], ['Empleados', c.emp], ['Perfil de riesgo', risk], ['Dividendo', c.bankrupt ? 'Quebró en la semana ' + c.bankrupt : NC.divYield(c) > 0 ? Math.round(NC.divYield(c) * 100) + ' % anual, se paga cada ' + NC.DIV_EVERY + ' semanas' : 'No reparte: reinvierte todo'], ['Rivales', (c.riv || []).map(x => m.corps[x] ? m.corps[x].short : x).concat(c.rivx || []).join(', ')]].filter(f => f[1]).map(f => '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>').join('') + '</dl>';
    if (c.desc) h += '<p>' + esc(c.desc) + '</p>';
    h += tradeBox(k);
    if (isAdmin()) h += '<div class="btns"><button class="btn yel" data-act="corp-edit" data-id="' + esc(k) + '">Editar corpo</button></div>';
    h += '</div>';
    el.innerHTML = h; el.hidden = false;
  }
  function tradeBox(k) {
    const m = S.market, c = m.corps[k], id = myAccId();
    let h = '<div class="panel" style="margin-top:14px"><h3 class="h3" style="margin-top:0">Operar a mercado</h3>';
    if (!id) return h + '<p class="sub">Para operar necesitás una cuenta. <a href="#cuenta" data-act="sheet-close">Abrila en «Mi cuenta»</a>.</p></div>';
    const a = S.accounts[id], p = (a.pos || {})[k], q = p ? p.q : 0;
    h += '<p class="sub">Tenés ' + NC.num0(q) + ' títulos' + (q ? ' (costo promedio ' + esc(NC.num2(p.c / q)) + ' Ed)' : '') + ' y ' + esc(NC.money(a.ed)) + ' líquidos.</p>';
    if (id !== S.me.id && !S.me.owner) return h + '<p class="sub">Esta cuenta la opera la Mano Negra.</p></div>';
    if (c.off) return h + '<p class="err">La cotización está suspendida.</p></div>';
    if (!m.cfg.open && !S.me.owner) return h + '<p class="err">El mercado está cerrado. Esperá a que la Mano Negra lo abra.</p></div>';
    h += '<div class="seg" role="group" aria-label="Tipo de orden"><button data-act="tf-side" data-id="C" aria-pressed="' + (S.tf.side === 'C') + '">Comprar</button><button data-act="tf-side" data-id="V" aria-pressed="' + (S.tf.side === 'V') + '">Vender</button></div>';
    h += '<label class="f" for="tf-q">Cantidad de títulos</label><div class="qty"><input type="number" id="tf-q" min="1" step="1" inputmode="numeric" value="' + esc(S.tf.q) + '"><button class="btn sm" data-act="tf-max">Máximo</button></div>';
    h += '<p class="tsum" id="tf-sum">' + esc(tradeSummary(k)) + '</p><p class="err" id="tf-err">' + esc(S.tf.err || '') + '</p>';
    h += '<div class="btns"><button class="btn red" data-act="tf-go" data-id="' + esc(k) + '"' + (S.busy ? ' disabled' : '') + '>' + (S.tf.side === 'C' ? 'Comprar a mercado' : 'Vender a mercado') + '</button></div>';
    h += '<details class="ord"><summary>Orden automática</summary><form id="f-order" data-id="' + esc(k) + '"><div class="row"><div><label class="f" for="or-t">Cuando</label><select id="or-t">' + Object.keys(NC.ORDER_T).map(t => '<option value="' + t + '">' + esc(NC.ORDER_T[t]) + '…</option>').join('') + '</select></div>' +
      '<div><label class="f" for="or-px">Precio (Ed)</label><input type="number" id="or-px" min="0.01" step="0.01" inputmode="decimal" required value="' + esc(NC.round2(c.price)) + '"></div><div><label class="f" for="or-q">Títulos</label><input type="number" id="or-q" min="1" step="1" inputmode="numeric" required value="1"></div></div>' +
      '<div class="btns"><button class="btn" type="submit">Guardar orden</button></div><p class="hint">Se revisa al cierre de cada semana y, si se cumple, se ejecuta sola a precio de mercado.</p></form></details></div>';
    return h;
  }
  function tradeSummary(k) {
    const m = S.market, c = m.corps[k], id = myAccId(); if (!id) return '';
    const a = S.accounts[id], q = Math.floor(parseNum(S.tf.q)), fee = (Number(m.cfg.fee) || 0) / 100;
    if (!(q > 0)) return 'Poné una cantidad entera mayor que cero.';
    if (S.tf.side === 'C') { const cost = q * c.price * (1 + fee); return 'Pagás ' + NC.money(cost) + (fee ? ' (incluye ' + NC.num2(fee * 100) + ' % de comisión)' : '') + ' · te quedan ' + NC.money(a.ed - cost); }
    const got = q * c.price * (1 - fee); return 'Cobrás ' + NC.money(got) + (fee ? ' (descontada la comisión)' : '') + ' · quedás con ' + NC.money(a.ed + got);
  }
  async function doTrade(accId, k, side, q) {
    const acc = S.accounts[accId], m = S.market;
    const na = NC.trade(acc, m, k, side, q, accId === S.me.id ? null : 'mn');
    await dupd('accounts/' + accId, { ed: na.ed, pos: na.pos, log: na.log, upd: Date.now() });
    const c = m.corps[k];
    return (side === 'C' ? 'Compraste ' : 'Vendiste ') + NC.num0(Math.floor(q)) + ' de ' + c.tk + ' a ' + NC.money(c.price) + '.';
  }

  /* ================= Mano Negra ================= */
  function viewMano() {
    const t = S.adminTab;
    let h = '<h1 class="h1">Panel de la Mano Negra</h1><p class="sub">Vos movés los hilos: tirás la semana, editás lo que haga falta y lo publicás para la mesa.</p>';
    h += '<div class="subtabs" role="group" aria-label="Secciones del panel" style="margin-top:12px">' + [['semana', 'Semana'], ['cuentas', 'Cuentas'], ['corpos', 'Corpos'], ['ajustes', 'Ajustes'], ['reglas', 'Reglas']].map(s => '<button data-act="atab" data-id="' + s[0] + '" aria-pressed="' + (t === s[0]) + '">' + s[1] + '</button>').join('') + '</div>';
    if (t === 'semana') h += tablePanel() + (S.draft ? draftEditor() : genPanel()) + ffPanel();
    else if (t === 'cuentas') h += accountsPanel();
    else if (t === 'corpos') h += corpsPanel();
    else if (t === 'ajustes') h += settingsPanel();
    else h += rulesPanel();
    return h;
  }
  function genPanel() {
    const m = S.market, n = m.week + 1;
    let h = '<section class="panel mn"><h2 class="h2">Tirar la semana ' + n + '</h2><p class="sub">' + esc(NC.fechaLarga(NC.weekDate(m.start, n))) + '. Cada una de las cuatro bolsas tira 1d60; la fase del ciclo, la deriva, el contagio y los arrastres modifican la tirada. Un 1 natural siempre es catástrofe y un 60 natural siempre es euforia.</p>';
    h += '<div class="dgrid" style="margin-top:12px">' + NC.EX_IDS.map(id => {
      const e = m.ex[id];
      const mods = [['Fase (' + NC.PHASES[e.phase].nombre + ', ' + (e.pw || 0) + ' sem.)', NC.phaseMod(e)], ['Deriva corporativa', Number(m.cfg.drift) || 0]];
      if (e.pend) mods.push([e.pendWhy || 'Arrastre', e.pend]);
      return '<div class="dex"><h3>' + NC.EXCHANGES[id].nombre + '</h3><ul class="mods">' + mods.map(x => '<li><span>' + esc(x[0]) + '</span><b>' + sign(x[1]) + '</b></li>').join('') + '<li><span>Contagio de las otras bolsas (promedio de sus tiradas)</span><b>±2</b></li></ul>' +
        '<div class="row"><div><label class="f" for="g-f-' + id + '">Forzar tirada natural</label><input type="number" id="g-f-' + id + '" min="1" max="60" placeholder="Al azar"></div><div><label class="f" for="g-x-' + id + '">Modificador extra</label><input type="number" id="g-x-' + id + '" min="-20" max="20" value="0"></div></div></div>';
    }).join('') + '</div>';
    h += '<div class="btns"><button class="btn red" data-act="gen"' + (S.busy ? ' disabled' : '') + '>Tirar 1d60 y armar el borrador</button></div><p class="hint">El borrador lo ves solo vos. Nada cambia para los jugadores hasta que lo publiques.</p></section>';
    if (m.week) h += '<section class="panel"><h2 class="h3" style="margin-top:0">Última semana publicada: ' + m.week + '</h2><p class="sub">Si te equivocaste, podés deshacerla desde Ajustes.</p><div class="btns"><a class="btn" href="#noticiero">Ver el noticiero</a></div></section>';
    return h;
  }
  function ffPanel() {
    const m = S.market;
    return '<section class="panel"><h2 class="h3" style="margin-top:0">Adelantar el tiempo</h2><p class="sub">Simula y publica varias semanas seguidas con tiradas al azar, cada una con su noticiero. En el medio nadie opera: las carteras quedan como están y su valor se actualiza semana a semana.' + (S.draft ? ' El borrador actual se descarta.' : '') + '</p>' +
      '<form id="f-ff" class="inline" style="margin-top:10px"><label class="f" for="ff-n" style="margin:0;align-self:center">Semanas</label><input type="number" id="ff-n" min="1" max="104" step="1" value="' + esc(S.ffN) + '" style="max-width:110px"><button class="btn red" type="submit"' + (S.busy ? ' disabled' : '') + '>Adelantar</button></form>' +
      '<p class="hint">Hoy es la semana ' + m.week + '. Podés deshacer las semanas de a una desde Ajustes.</p></section>';
  }
  function draftEditor() {
    const m = S.market, d = S.draft;
    if (d.week !== m.week + 1) return '<section class="panel mn"><h2 class="h2">El borrador quedó viejo</h2><p>Es de la semana ' + d.week + ' pero la próxima es la ' + (m.week + 1) + '.</p><div class="btns"><button class="btn danger" data-act="draft-discard">Descartar borrador</button></div></section>';
    let h = '<section class="panel mn"><h2 class="h2">Borrador · Semana ' + d.week + '</h2><p class="sub">' + esc(NC.fechaLarga(d.date)) + '. Solo vos lo ves. Ajustá variaciones y textos, y publicá cuando esté listo.' + (S.draftDirty ? ' Guardando…' : '') + '</p>';
    h += '<div class="dgrid" style="margin-top:12px">' + NC.EX_IDS.map(id => {
      const x = d.ex[id];
      return '<div class="dex"><h3>' + NC.EXCHANGES[id].nombre + '</h3><div style="display:flex;gap:12px;align-items:center">' + die(x.n, x.e, x.b) + '<p style="margin:0;font:600 15px/1.35 var(--cond)">' + esc(NC.BANDS[x.b].nombre + ' ' + x.int) + '<br>' + esc(NC.EVENTS[x.ev] || x.ev) + '</p></div>' +
        '<ul class="mods"><li><span>Tirada natural</span><b>' + x.n + '</b></li>' + (x.mods || []).map(mm => '<li><span>' + esc(mm.label) + '</span><b>' + sign(mm.v) + '</b></li>').join('') + '<li><span>Tirada efectiva</span><b>' + x.e + '</b></li></ul>' +
        '<div class="row"><div><label class="f" for="dx-R-' + id + '">Variación del índice (%)</label><input type="number" step="0.01" id="dx-R-' + id + '" data-dx="R" data-ex="' + id + '" value="' + (x.R * 100).toFixed(2) + '"></div>' +
        '<div><label class="f" for="dx-to-' + id + '">Fase siguiente</label><select id="dx-to-' + id + '" data-dx="to" data-ex="' + id + '">' + Object.keys(NC.PHASES).map(p => '<option value="' + p + '"' + (x.to === p ? ' selected' : '') + '>' + NC.PHASES[p].nombre + '</option>').join('') + '</select></div></div>' +
        '<p class="hint">Nivel nuevo: <b id="lv-' + id + '">' + esc(NC.num2(x.level)) + '</b> puntos. Si cambiás el índice, las corpos de esta bolsa se ajustan según su beta (salvo las que edites a mano).</p></div>';
    }).join('') + '</div>';
    h += '<h3 class="h3">Corpos</h3><div class="scroll"><table class="tbl"><thead><tr><th>Corpo</th><th class="r">Tirada</th><th class="r">Variación %</th><th class="r">Precio nuevo</th></tr></thead><tbody>';
    for (const k of m.order) {
      const o = d.corps[k], c = m.corps[k]; if (!o || !c) continue;
      h += '<tr><td><span class="tk">' + emblem(c, 24) + esc(c.tk) + '</span>' + (o.fac ? ' <span class="pill">facción ' + esc(NC.pct(o.fac)) + '</span>' : '') + (o.riv ? ' <span class="pill">rival ' + esc(NC.pct(o.riv)) + '</span>' : '') + (o.evt ? ' <span class="pill mn">evento ' + esc(NC.pct(o.evt)) + '</span>' : '') + '</td><td class="r">' + o.n + '</td><td class="r"><input class="sm" type="number" step="0.1" data-dc="' + esc(k) + '" value="' + (o.r * 100).toFixed(2) + '" aria-label="Variación de ' + esc(c.tk) + '"></td><td class="r num" id="pr-' + esc(k) + '">' + esc(NC.num2(o.price)) + '</td></tr>';
    }
    h += '</tbody></table></div>';
    const nw = d.news || {};
    h += '<h3 class="h3">Noticiero</h3><p class="hint">Los textos se escribieron con los números de la tirada. Si cambiaste porcentajes, tocá «Reescribir con los números nuevos» (pisa lo que hayas editado a mano).</p>';
    h += '<label class="f" for="dn-intro">Apertura</label><textarea id="dn-intro" data-dn="news.intro">' + esc(nw.intro) + '</textarea>';
    (nw.items || []).forEach((it, i) => {
      h += '<fieldset><legend>' + esc(it.tag) + '</legend><label class="f" for="dn-t-' + i + '">Título</label><input type="text" id="dn-t-' + i + '" data-dn="news.items.' + i + '.title" value="' + esc(it.title) + '"><label class="f" for="dn-b-' + i + '">Texto</label><textarea id="dn-b-' + i + '" data-dn="news.items.' + i + '.body">' + esc(it.body) + '</textarea></fieldset>';
    });
    (nw.street || []).forEach((s, i) => {
      h += '<fieldset><legend>Impacto en la calle ' + (i + 1) + '</legend><label class="f" for="ds-t-' + i + '">Qué pasa</label><textarea id="ds-t-' + i + '" data-dn="news.street.' + i + '.text">' + esc(s.text) + '</textarea><label class="f" for="ds-f-' + i + '">Para la mesa</label><input type="text" id="ds-f-' + i + '" data-dn="news.street.' + i + '.fx" value="' + esc(s.fx) + '"></fieldset>';
    });
    (d.hooks || []).forEach((g, i) => { h += '<label class="f" for="dh-' + i + '">Gancho ' + (i + 1) + ' (solo vos)</label><textarea id="dh-' + i + '" data-dn="hooks.' + i + '">' + esc(g) + '</textarea>'; });
    h += '<label class="f" for="dn-outro">Cierre</label><textarea id="dn-outro" data-dn="news.outro">' + esc(nw.outro) + '</textarea><label class="f" for="dn-sp">Auspicio</label><input type="text" id="dn-sp" data-dn="news.sponsor" value="' + esc(nw.sponsor) + '">';
    h += '<div class="btns"><button class="btn red" data-act="publish"' + (S.busy ? ' disabled' : '') + '>Publicar semana ' + d.week + '</button><button class="btn" data-act="draft-regen">Reescribir con los números nuevos</button><button class="btn" data-act="draft-newtext">Otra versión de los textos</button><button class="btn" data-act="draft-reroll">Volver a tirar</button><button class="btn danger" data-act="draft-discard">Descartar</button></div>' + (S.busy ? '<p class="hint">' + esc(S.busy) + '</p>' : '') + '</section>';
    return h;
  }
  function accountsPanel() {
    const m = S.market, ids = Object.keys(S.accounts).sort((a, b) => accName(a, S.accounts[a]).localeCompare(accName(b, S.accounts[b])));
    let h = '<section class="panel mn"><h2 class="h2">Cuentas</h2><p class="sub">Ajustá Ed y títulos de cualquiera, u operá a mercado por una cuenta.</p>';
    if (!ids.length) h += '<p class="empty">Todavía no hay cuentas.</p>';
    else {
      h += '<div class="scroll"><table class="tbl stack"><thead><tr><th>Inversor</th><th>Tipo</th><th class="r">Ed líquido</th><th class="r">Valor total</th><th></th></tr></thead><tbody>';
      for (const id of ids) { const a = S.accounts[id]; h += '<tr' + (S.editAcc === id ? ' class="me"' : '') + '><td data-l="Inversor"><b>' + esc(accName(id, a)) + '</b>' + (a.owner && S.names[a.owner] && S.names[a.owner] !== a.alias ? ' <small class="sub">' + esc(S.names[a.owner]) + '</small>' : '') + '</td><td data-l="Tipo">' + (a.owner ? 'Jugador' : 'Manual') + '</td><td class="r num" data-l="Ed líquido">' + esc(NC.money(a.ed)) + '</td><td class="r num" data-l="Valor total">' + esc(NC.money(NC.totalValue(a, m))) + '</td><td class="r" data-l=""><button class="btn sm" data-act="acc-edit" data-id="' + esc(id) + '">Editar</button></td></tr>'; }
      h += '</tbody></table></div>';
    }
    const free = S.users.filter(u => !S.accounts[u.id]);
    if (free.length) h += '<h3 class="h3">Usuarios sin cuenta</h3><p class="hint">Están en usuarios.txt pero todavía no abrieron su cuenta. Podés abrírsela vos para cargarle Ed y títulos antes de la sesión.</p><div class="btns">' + free.map(u => '<button class="btn sm" data-act="acc-open" data-id="' + esc(u.id) + '">Abrir cuenta de ' + esc(u.name) + (u.role === 'mano' ? ' (Mano Negra)' : '') + '</button>').join('') + '</div>';
    h += '<form id="f-newacc"><h3 class="h3">Nueva cuenta manual</h3><p class="hint">Para alguien que no tiene usuario en usuarios.txt: la operás vos y la puede seguir desde «Mi cuenta».</p><div class="row"><div><label class="f" for="na-alias">Alias</label><input type="text" id="na-alias" maxlength="32" required></div><div><label class="f" for="na-ed">Ed inicial</label><input type="number" id="na-ed" min="0" step="1" value="' + esc(m.cfg.startEd) + '"></div></div><div class="btns"><button class="btn yel" type="submit">Crear cuenta</button></div></form></section>';
    const id = S.editAcc, a = id && S.accounts[id];
    if (a) {
      h += '<section class="panel mn" id="acc-ed"><h2 class="h2">Editar: ' + esc(accName(id, a)) + '</h2>';
      h += '<form id="f-accedit"><div class="row"><div><label class="f" for="ae-alias">Alias</label><input type="text" id="ae-alias" maxlength="32" value="' + esc(a.alias || '') + '"></div><div><label class="f" for="ae-ed">Ed líquido</label><input type="number" id="ae-ed" step="0.01" value="' + esc(Number(a.ed || 0).toFixed(2)) + '"></div></div>';
      h += '<h3 class="h3">Títulos</h3><div class="row">' + m.order.filter(k => m.corps[k]).map(k => { const p = (a.pos || {})[k]; return '<div><label class="f" for="ae-q-' + esc(k) + '">' + esc(m.corps[k].tk) + ' <span class="sub">(' + esc(NC.num2(m.corps[k].price)) + ')</span></label><input type="number" id="ae-q-' + esc(k) + '" data-aq="' + esc(k) + '" min="0" step="1" value="' + (p ? p.q : 0) + '"></div>'; }).join('') + '</div>';
      h += '<p class="hint">Si subís títulos, se suman al costo al precio actual. Cada ajuste queda en los movimientos de la cuenta.</p><div class="btns"><button class="btn yel" type="submit">Guardar ajustes</button><button class="btn ghost" type="button" data-act="acc-close">Cerrar</button></div></form>';
      h += '<form id="f-acctrade"><h3 class="h3">Operar a mercado por esta cuenta</h3><div class="row"><div><label class="f" for="at-k">Corpo</label><select id="at-k">' + m.order.filter(k => m.corps[k] && !m.corps[k].off).map(k => '<option value="' + esc(k) + '">' + esc(m.corps[k].tk + ' · ' + NC.num2(m.corps[k].price) + ' Ed') + '</option>').join('') + '</select></div><div><label class="f" for="at-s">Orden</label><select id="at-s"><option value="C">Comprar</option><option value="V">Vender</option></select></div><div><label class="f" for="at-q">Títulos</label><input type="number" id="at-q" min="1" step="1" value="1"></div></div><div class="btns"><button class="btn" type="submit">Ejecutar a mercado</button></div></form>';
      h += logHTML(a) + '</section>';
    }
    return h;
  }
  /* Corpos del catálogo (y de las salidas a bolsa) que todavía no están en esta bolsa. */
  const catalogMissing = m => NC.CATALOG.concat(NC.IPO_POOL).filter(x => !m.corps[x.id]);
  function catalogHTML() {
    const m = S.market, miss = catalogMissing(m);
    if (!miss.length) return '';
    let h = '<section class="panel"><div class="ph"><h2 class="h3" style="margin:0">Catálogo</h2>' + (miss.length > 1 ? '<button class="btn sm yel" data-act="cat-all">Sumar todas</button>' : '') + '</div><p class="sub">Corpos listas para sumar a tu bolsa. Entran con su precio inicial y empiezan a moverse la semana que viene.</p><ul class="plays">';
    h += miss.map(x => '<li><div><b>' + esc(x.short) + '</b> · ' + esc((NC.EXCHANGES[x.ex] || {}).nombre || x.ex) + ' · ' + esc(NC.SECTORS[x.sector] || x.sector) + '<br><small class="sub">' + esc(x.desc || '') + '</small></div><div class="btns"><button class="btn sm" data-act="cat-add" data-id="' + esc(x.id) + '">Sumar</button></div></li>').join('');
    return h + '</ul></section>';
  }
  function corpsPanel() {
    const m = S.market;
    let h = '<section class="panel mn"><h2 class="h2">Corpos</h2><p class="sub">Editá datos, imagen y perfil de riesgo, suspendé la cotización o sumá corpos nuevas.</p><div class="btns"><button class="btn yel" data-act="corp-new">Nueva corpo</button></div>';
    h += '<div class="scroll" style="margin-top:10px"><table class="tbl stack"><thead><tr><th>Corpo</th><th>Bolsa</th><th class="r">Precio</th><th class="r">Tenedores</th><th></th></tr></thead><tbody>';
    for (const k of m.order) {
      const c = m.corps[k]; if (!c) continue;
      const holders = Object.values(S.accounts).filter(a => a.pos && a.pos[k] && a.pos[k].q > 0).length;
      h += '<tr><td data-l="Corpo"><span class="tk">' + emblem(c, 28) + '<span><b>' + esc(c.short) + '</b> <small class="sub">' + esc(c.tk) + '</small>' + (c.off ? ' <span class="pill">suspendida</span>' : '') + '</span></span></td><td data-l="Bolsa">' + NC.EXCHANGES[c.ex].idx + '</td><td class="r num" data-l="Precio">' + esc(NC.num2(c.price)) + '</td><td class="r" data-l="Tenedores">' + holders + '</td><td class="r" data-l=""><div class="btnrow"><button class="btn sm" data-act="corp-edit" data-id="' + esc(k) + '">Editar</button><button class="btn sm" data-act="corp-off" data-id="' + esc(k) + '">' + (c.off ? 'Reactivar' : 'Suspender') + '</button>' + (holders || !c.custom ? '' : '<button class="btn sm danger" data-act="corp-del" data-id="' + esc(k) + '">Borrar</button>') + '</div></td></tr>';
    }
    h += '</tbody></table></div></section>';
    if (S.corpForm) h += corpForm();
    h += catalogHTML();
    return h;
  }
  function corpForm() {
    const f = S.corpForm, m = S.market, isNew = !f.id;
    const opt = (o, v) => Object.keys(o).map(k => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(typeof o[k] === 'string' ? o[k] : o[k].nombre) + '</option>').join('');
    let h = '<section class="panel mn" id="corp-form"><h2 class="h2">' + (isNew ? 'Nueva corpo' : 'Editar ' + esc(f.short || f.name)) + '</h2><p class="sub">Con estos datos el noticiero arma la narrativa: rubro, rostro, productos, instalaciones, barrio y rivales.</p><form id="f-corp">';
    h += '<div class="row"><div><label class="f" for="cf-name">Nombre completo *</label><input type="text" id="cf-name" maxlength="60" required value="' + esc(f.name || '') + '"></div>' +
      '<div><label class="f" for="cf-short">Nombre corto *</label><input type="text" id="cf-short" maxlength="24" required value="' + esc(f.short || '') + '"></div>' +
      '<div><label class="f" for="cf-tk">Ticker * (2 a 6)</label><input type="text" id="cf-tk" maxlength="6" required value="' + esc(f.tk || '') + '"' + (isNew ? '' : ' readonly') + '></div>' +
      '<div><label class="f" for="cf-ex">Bolsa *</label><select id="cf-ex">' + NC.EX_IDS.map(id => '<option value="' + id + '"' + (f.ex === id ? ' selected' : '') + '>' + NC.EXCHANGES[id].nombre + '</option>').join('') + '</select></div>' +
      '<div><label class="f" for="cf-sector">Rubro *</label><select id="cf-sector">' + opt(NC.SECTORS, f.sector || 'otro') + '</select></div>' +
      '<div><label class="f" for="cf-risk">Perfil de riesgo *</label><select id="cf-risk"><option value="">Personalizado (ver avanzado)</option>' + opt(NC.RISK, f.risk || '') + '</select></div>' +
      (isNew ? '<div><label class="f" for="cf-p0">Precio inicial (Ed) *</label><input type="number" id="cf-p0" min="1" step="0.01" required value="' + esc(f.p0 || 50) + '"></div>' : '') +
      '<div><label class="f" for="cf-sede">Sede</label><input type="text" id="cf-sede" maxlength="60" value="' + esc(f.sede || '') + '"></div>' +
      '<div><label class="f" for="cf-jefe">Funcionario jefe</label><input type="text" id="cf-jefe" maxlength="60" value="' + esc(f.jefe || '') + '"></div>' +
      '<div><label class="f" for="cf-rostro">Rostro</label><input type="text" id="cf-rostro" maxlength="60" value="' + esc(f.rostro || '') + '"></div>' +
      '<div><label class="f" for="cf-emp">Empleados</label><input type="text" id="cf-emp" maxlength="40" value="' + esc(f.emp || '') + '"></div>' +
      '<div><label class="f" for="cf-barrio">Barrio de Night City donde opera</label><select id="cf-barrio">' + NC.BARRIOS.map(b => '<option' + (f.barrio === b ? ' selected' : '') + '>' + esc(b) + '</option>').join('') + '</select></div></div>';
    h += '<label class="f" for="cf-prod">Productos o servicios (separados por coma)</label><input type="text" id="cf-prod" maxlength="300" placeholder="Por ejemplo: implantes oculares, lentes de combate" value="' + esc((f.prod || []).join(', ')) + '">';
    h += '<label class="f" for="cf-act">Instalaciones o activos (separados por coma)</label><input type="text" id="cf-act" maxlength="300" placeholder="Por ejemplo: su planta de Heywood, su torre del centro" value="' + esc((f.act || []).join(', ')) + '">';
    h += '<label class="f">Rivales en la bolsa</label><div class="row">' + m.order.filter(k => m.corps[k] && k !== f.id).map(k => '<label class="chk"><input type="checkbox" data-riv="' + esc(k) + '"' + ((f.riv || []).includes(k) ? ' checked' : '') + '>' + esc(m.corps[k].tk) + '</label>').join('') + '</div>';
    h += '<label class="f" for="cf-rivx">Rivales fuera de la bolsa (separados por coma)</label><input type="text" id="cf-rivx" maxlength="200" value="' + esc((f.rivx || []).join(', ')) + '">';
    h += '<label class="f" for="cf-desc">Descripción *</label><textarea id="cf-desc" maxlength="900" required>' + esc(f.desc || '') + '</textarea>';
    h += '<div class="row"><div><label class="f" for="cf-color">Color del emblema</label><input type="text" id="cf-color" maxlength="9" placeholder="#c8001a" value="' + esc(f.color || '') + '"></div><div><label class="f" for="cf-glyph">Símbolo (1 a 3 letras)</label><input type="text" id="cf-glyph" maxlength="3" value="' + esc(f.glyph || '') + '"></div></div>';
    h += '<label class="f" for="cf-img">Imagen o logo propio</label><input type="file" id="cf-img" accept="image/png,image/jpeg,image/webp,image/gif"><p class="hint">Se achica a 112 px y se guarda dentro de la base.</p><div class="preview">' + emblem(f, 56) + '<span class="hint" id="cf-imgmsg">' + (f.img || f.imgData ? 'Tiene imagen propia.' : 'Sin imagen: se usa el emblema generado.') + '</span>' + (f.img || f.imgData ? ' <button class="btn sm ghost" type="button" data-act="corp-noimg">Quitar imagen</button>' : '') + '</div>';
    h += '<details' + (f.risk ? '' : ' open') + '><summary>Avanzado: cómo se mueve en el mercado</summary><div class="row"><div><label class="f" for="cf-beta">Beta (sensibilidad a su bolsa)</label><input type="number" id="cf-beta" step="0.05" value="' + esc(f.beta == null ? 1 : f.beta) + '"></div><div><label class="f" for="cf-xb">Beta cruzada (al promedio de las otras bolsas)</label><input type="number" id="cf-xb" step="0.05" value="' + esc(f.xb || 0) + '"></div><div><label class="f" for="cf-idio">Volatilidad propia (%)</label><input type="number" id="cf-idio" step="0.5" min="0" max="40" value="' + esc(((f.idio == null ? 0.07 : f.idio) * 100).toFixed(1)) + '"></div></div><label class="chk"><input type="checkbox" id="cf-tt"' + (f.special === 'trauma' ? ' checked' : '') + '> Usar la regla defensiva de Trauma Team (sube en Bear y solo cae por debajo del umbral)</label></details>';
    h += '<div class="btns"><button class="btn yel" type="submit"' + (S.busy ? ' disabled' : '') + '>' + (isNew ? 'Crear corpo' : 'Guardar cambios') + '</button><button class="btn ghost" type="button" data-act="corp-cancel">Cancelar</button></div><p class="err" id="cf-err"></p></form></section>';
    return h;
  }
  function settingsPanel() {
    const m = S.market, c = m.cfg;
    let h = '<section class="panel mn"><h2 class="h2">Ajustes del mercado</h2><form id="f-cfg"><div class="row">' +
      '<div><label class="f" for="cg-start">Ed para cuentas nuevas</label><input type="number" id="cg-start" min="0" step="1" value="' + esc(c.startEd) + '"></div>' +
      '<div><label class="f" for="cg-fee">Comisión por operación (%)</label><input type="number" id="cg-fee" min="0" max="20" step="0.1" value="' + esc(c.fee) + '"></div>' +
      '<div><label class="f" for="cg-tt">Trauma Team solo cae con tirada ≤</label><input type="number" id="cg-tt" min="0" max="40" step="1" value="' + esc(c.ttT) + '"></div>' +
      '<div><label class="f" for="cg-drift">Deriva corporativa (mod. al d60)</label><input type="number" id="cg-drift" min="-5" max="5" step="1" value="' + esc(c.drift) + '"></div>' +
      '<div><label class="f" for="cg-date">Fecha de la semana 0</label><input type="date" id="cg-date" value="' + esc(m.start) + '"></div></div>' +
      '<label class="chk"><input type="checkbox" id="cg-open"' + (c.open ? ' checked' : '') + '> Mercado abierto (los jugadores pueden comprar y vender)</label>' +
      '<label class="chk"><input type="checkbox" id="cg-plays"' + (c.plays !== false ? ' checked' : '') + '> Jugadas de los jugadores (pueden mandar su tirada desde «Mi cuenta»)</label>' +
      '<label class="chk"><input type="checkbox" id="cg-bank"' + (c.bank !== false ? ' checked' : '') + '> Banco de los jugadores (cargan sus ingresos y egresos de la partida desde «Mi cuenta»)</label>' +
      '<label class="chk"><input type="checkbox" id="cg-ipo"' + (c.ipo !== false ? ' checked' : '') + '> Salidas a bolsa (de vez en cuando entra una corpo nueva)</label>' +
      '<label class="chk"><input type="checkbox" id="cg-cont"' + (c.contagion !== false ? ' checked' : '') + '> Contagio entre bolsas (±2 según el promedio de las tiradas de las otras)</label>' +
      '<label class="chk"><input type="checkbox" id="cg-phase"' + (c.showPhase ? ' checked' : '') + '> Mostrar a los jugadores la fase de Wyckoff (acumulación o distribución)</label>' +
      '<h3 class="h3">Préstamos del fixer</h3>' +
      '<label class="chk"><input type="checkbox" id="cg-loan"' + (c.loanOn !== false ? ' checked' : '') + '> Préstamos habilitados</label>' +
      '<div class="row4"><div><label class="f" for="cg-lmax">Presta hasta (% del valor neto)</label><input type="number" id="cg-lmax" min="0" max="300" step="5" value="' + esc(Math.round(NC.loanCfg(m).max * 100)) + '"></div>' +
      '<div><label class="f" for="cg-lrate">Interés semanal (%)</label><input type="number" id="cg-lrate" min="0" max="50" step="0.1" value="' + esc(NC.round2(NC.loanCfg(m).rate * 100)) + '"></div>' +
      '<div><label class="f" for="cg-lcall">Cobradores si la deuda pasa del (% del valor neto)</label><input type="number" id="cg-lcall" min="10" max="500" step="5" value="' + esc(Math.round(NC.loanCfg(m).call * 100)) + '"></div>' +
      '<div><label class="f" for="cg-lfee">Comisión de los cobradores (%)</label><input type="number" id="cg-lfee" min="0" max="100" step="1" value="' + esc(Math.round(NC.loanCfg(m).fee * 100)) + '"></div></div>' +
      '<p class="hint">Si cerrás los préstamos, nadie puede pedir más, pero las deudas que ya existen siguen cobrando interés hasta que se devuelvan.</p>' +
      '<div class="btns"><button class="btn yel" type="submit">Guardar ajustes</button></div></form></section>';
    h += '<section class="panel"><h2 class="h3" style="margin-top:0">Vista</h2><p class="sub">Mirá la bolsa como la ve un jugador, sin fases ocultas ni ganchos.</p><div class="btns"><button class="btn" data-act="as-player">Ver como jugador</button></div></section>';
    h += '<section class="panel"><h2 class="h3" style="margin-top:0">Respaldo</h2><p class="sub">El plan gratis de Firebase no guarda copias automáticas. Descargá un respaldo después de cada sesión: incluye el mercado, los noticieros, los ganchos y todas las cuentas.</p>' + restoreHTML() + '</section>';
    h += '<section class="panel"><h2 class="h3" style="margin-top:0;color:var(--down)">Zona peligrosa</h2>';
    h += '<p class="sub">Deshacer devuelve índices y precios a la semana anterior y borra su noticiero. Las operaciones que hicieron los jugadores se mantienen.</p><div class="btns"><button class="btn danger" data-act="undo"' + (m.week ? '' : ' disabled') + '>Deshacer la semana ' + m.week + '</button></div>';
    h += '<p class="sub" style="margin-top:14px">Reiniciar vuelve a cargar las corpos del manual, borra todas las semanas y arranca un mercado nuevo con ' + NC.MIN_PRE + ' semanas de historia. Los ajustes se mantienen.</p><div class="btns"><button class="btn danger" data-act="reset">Reiniciar el mercado…</button></div></section>';
    return h;
  }
  function rulesPanel() {
    const m = S.market;
    return '<section class="panel"><h2 class="h2">Cómo funciona el motor</h2><p class="sub">Solo lo ve la Mano Negra. Los jugadores ven cómo cerró cada mercado, nunca las tiradas.</p>' +
      '<p><b>Cuatro bolsas.</b> ' + NC.EX_IDS.map(x => esc(NC.EXCHANGES[x].nombre) + ' (' + esc(corpsOf(x).map(k => m.corps[k].short).join(', ')) + ')').join('; ') + '. Las corpos nuevas van a la bolsa que elijas.</p>' +
      '<p><b>1d60 por bolsa.</b> 1–10 Bear market duro, 11–20 Bear market, 21–40 Lateral, 41–50 Bull market, 51–60 Bull market duro. Dentro de cada banda el número importa: un 1 es una catástrofe (el índice cae entre 10 y 16 %), un 10 es una caída de 3 a 4 %, un 20 apenas un 1 % y un 60 una euforia de 7 a 11 %. Las caídas son más violentas que las subas, como en los mercados reales, y la volatilidad acumulada decide dónde cae cada semana dentro de ese rango.</p>' +
      '<p><b>Modificadores.</b> La tirada natural se ajusta con la fase del ciclo, la deriva corporativa (+2 por defecto, la inflación de la reconstrucción), el contagio de las otras bolsas (±2 según el promedio de sus tiradas) y los arrastres de eventos de la semana anterior. Un 1 natural siempre es catástrofe y un 60 natural siempre es euforia.</p>' +
      '<p><b>Ciclo de Wyckoff.</b> Cada bolsa está en Acumulación, Tendencia alcista, Distribución o Tendencia bajista. Las tendencias suman o restan 4 al d60 y se cansan con el tiempo; los rangos acumulan presión de ruptura. Eventos: spring (sacudida que rebota), signo de fuerza (ruptura alcista), clímax comprador (techo eufórico), upthrust (trampa alcista), signo de debilidad (ruptura bajista), clímax vendedor (capitulación que suele marcar el piso) y rebote del gato muerto. En 20.000 semanas simuladas, las alzas duran unas 8 semanas, las bajas unas 6 y los rangos unas 4.</p>' +
      '<p><b>Corpos.</b> Cada corpo tira su propio 1d60 (su noticia de la semana) y se mueve según su beta con su bolsa más ese golpe propio; la beta cruzada la ata al promedio de las otras bolsas. Las tres facciones de Arasaka compiten: la que mejor tira le saca valor a la que peor tira. Una tirada extrema de una corpo golpea a un rival.</p>' +
      '<p><b>Trauma Team.</b> Sube un poco en los Bear, algo más en los Bull y solo cae cuando la tirada efectiva de su bolsa es igual o menor al umbral (10 por defecto, configurable en Ajustes). Cuando cae, lo hace a un 40 % de lo que cae su bolsa.</p>' +
      '<p><b>Pisos.</b> Ninguna acción baja de ' + esc(NC.money(NC.MIN_PRICE)) + ' ni ningún índice de ' + NC.MIN_LEVEL + ' punto, y nada pierde más del 95 % en una semana, aunque edites los números a mano.</p>' +
      '<p><b>Volatilidad.</b> Después de semanas violentas, las siguientes también se mueven más (índice del pánico).</p>' +
      '<h3 class="h3">La mesa</h3>' +
      '<p><b>Jugadas.</b> Cada jugador manda una por semana desde «Mi cuenta»: estadística + habilidad + 1d10 + Suerte contra DV 15 (17 contra Arasaka y Militech). Mover una bolsa (FRI + Conocimiento de la calle, Sobornar o Persuasión; EMP + Conversación): éxito ' + sign(2) + ', éxito por 5 o más ' + sign(4) + ', 10 natural ' + sign(6) + '; fallar por 5 o más o sacar 1 la mueve 2 para el otro lado. Hackear (TEC + Electrónica/Tecnología de seguridad): DV +4 y el doble de efecto; si es pifia no mueve nada y aparece Netwatch en el noticiero y en tus ganchos. Leer una bolsa (INT + Negocios) y Auditar una corpo (INT + Contabilidad): con éxito le llega el dato cuando tirás la semana; con pifia, un dato falso. Entre todas, las jugadas mueven una bolsa como mucho ' + NC.PLAY_CAP + ' puntos. Solo cuentan las que aprobás.</p>' +
      '<p><b>Eventos de la partida.</b> Lo que pasa en la mesa le pega a una corpo (golpe o empujón de más o menos 5, 12 o 25 % en la semana) o a una bolsa entera (5, 10 o 15 puntos al d60). Sale primero en el noticiero como «Último momento». En el titular y el texto podés usar {corp}, {barrio}, {jefe} y {pct}.</p>' +
      '<h3 class="h3">Economía</h3>' +
      '<p><b>Dividendos.</b> Cada ' + NC.DIV_EVERY + ' semanas las corpos tranquilas pagan: 5 % anual las de volatilidad propia baja, 2 % las normales, 4 % Trauma Team; las volátiles no reparten. Se cobra al publicar la semana.</p>' +
      '<p><b>Órdenes automáticas.</b> Comprar si baja a, vender si cae a, vender si sube a. Se revisan al cerrar cada semana con el precio nuevo y se ejecutan a mercado, con comisión, si alcanza el efectivo o los títulos.</p>' +
      '<p><b>Préstamos.</b> ' + (NC.loanCfg(m).on ? 'Un fixer presta hasta el ' + Math.round(NC.loanCfg(m).max * 100) + ' % del valor neto de la cuenta, al ' + String(NC.round2(NC.loanCfg(m).rate * 100)).replace('.', ',') + ' % semanal. Si la deuda pasa del ' + Math.round(NC.loanCfg(m).call * 100) + ' % del valor neto, los cobradores venden lo necesario para dejarla en el máximo y se cobran un ' + Math.round(NC.loanCfg(m).fee * 100) + ' %. Sale en el noticiero sin nombres y en tus ganchos con nombres. El valor de las cuentas (y el ranking) ya descuenta la deuda. Las condiciones se cambian en Ajustes.' : 'Cerrados (se abren en Ajustes). Las deudas que ya existen siguen cobrando interés.') + '</p>' +
      '<p><b>Banco.</b> ' + (m.cfg.bank !== false ? 'Cada jugador carga desde «Mi cuenta» lo que gana o gasta en la partida, con un concepto. Funciona por pacto de caballeros: no hay control, pero cada movimiento queda en sus movimientos y te avisa cuando lo hace. Los títulos los sigue ajustando solo la Mano Negra.' : 'Cerrado (se abre en Ajustes).') + '</p>' +
      '<p><b>Quiebras y salidas a bolsa.</b> Una corpo que pierde el 95 % de su precio de estreno quiebra: deja de cotizar y sus acciones valen cero (las facciones de Arasaka no quiebran). Cada semana hay un 3 % de chances de que salga a bolsa una corpo nueva (25 % si alguna quebró hace poco); se puede apagar en Ajustes.</p>' +
      '<p><b>Deshacer</b> devuelve el mercado, pero no los dividendos, intereses, órdenes ni cobradores que ya se aplicaron a las cuentas.</p></section>';
  }

  function restoreHTML(noBackup) {
    return '<div class="btns">' + (noBackup ? '' : '<button class="btn" data-act="backup"' + (S.busy ? ' disabled' : '') + '>Descargar respaldo</button>') +
      '<label class="btn ghost" for="rs-file">Restaurar un respaldo…</label><input type="file" id="rs-file" accept="application/json,.json" hidden></div>' +
      '';
  }
  function viewInit() {
    const old = S.market && NC.isLegacy(S.market) ? S.market : null;
    if (!S.me.owner) return old ? '<div class="gate"><h1 class="h1">La bolsa se está actualizando</h1><p>La Mano Negra tiene que reabrirla con las cuatro bolsas nuevas. Tu cuenta y tus títulos se mantienen.</p></div>'
      : '<div class="gate"><h1 class="h1">La bolsa todavía no abrió</h1><p>La Mano Negra tiene que inicializar el mercado. Volvé en un rato.</p></div>';
    const start = old && /^(19|2\d)\d{2}-\d{2}-\d{2}$/.test(old.start || '') ? old.start : '2045-01-23';   // un año 0001 es un error de tipeo
    const ed = old && old.cfg && old.cfg.startEd != null ? old.cfg.startEd : 2000;
    return '<div class="gate" style="text-align:left"><h1 class="h1">' + (old ? 'Reabrir la bolsa con cuatro bolsas' : 'Abrir la bolsa de Night City') + '</h1>' +
      (old ? '<p class="sub">La bolsa abierta (semana ' + old.week + ') usa el formato anterior de dos bolsas. Al reabrirla se generan semanas nuevas y se borran las anteriores; las cuentas conservan su Ed, sus títulos y sus movimientos.</p>' : '') +
      '<p class="sub">Se cargan las 3 facciones de Arasaka y las 11 corpos del manual (págs. 267–282), repartidas en cuatro bolsas: Bolsa Arasaka, Bolsa Militech, Mercado Americano y Mercado Extranjero.</p>' +
      '<form id="f-init" class="panel mn" novalidate><div class="row"><div><label class="f" for="in-pre">Semanas de historia previa (mínimo ' + NC.MIN_PRE + ')</label><input type="number" id="in-pre" min="' + NC.MIN_PRE + '" max="104" step="1" value="' + NC.MIN_PRE + '"></div>' +
      '<div><label class="f" for="in-date">Fecha de la semana 0</label><input type="date" id="in-date" value="' + esc(start) + '"></div>' +
      '<div><label class="f" for="in-ed">Ed para cada cuenta nueva</label><input type="number" id="in-ed" min="0" step="1" value="' + esc(ed) + '"></div></div>' +
      '<p class="hint">La historia previa se simula con el mismo motor, para que los gráficos y el noticiero arranquen con contexto.</p><p class="err" id="in-err"></p><div class="btns"><button class="btn red" type="submit"' + (S.busy ? ' disabled' : '') + '>' + (old ? 'Reabrir la bolsa' : 'Abrir la bolsa') + '</button></div>' + (S.busy ? '<p class="hint">' + esc(S.busy) + '</p>' : '') + '</form>' +
      '<section class="panel"><h2 class="h3" style="margin-top:0">¿Tenés un respaldo?</h2><p class="sub">Si la base se vació o cambiaste de proyecto de Firebase, cargá el último respaldo descargado y la bolsa sigue donde estaba.</p>' + restoreHTML(true) + '</section></div>';
  }
  function viewLogin() {
    return '<div class="gate"><h1 class="h1">Entrá a la bolsa</h1><p>Usá el usuario y la contraseña que te pasó la Mano Negra.</p>' +
      '<form id="f-login" class="panel" style="text-align:left" autocomplete="on"><label class="f" for="lg-u">Usuario</label><input type="text" id="lg-u" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="32" required>' +
      '<label class="f" for="lg-p">Contraseña</label><div class="pw"><input type="password" id="lg-p" name="password" autocomplete="current-password" maxlength="64" required><button type="button" class="pw-eye" data-act="pw-toggle" aria-controls="lg-p" aria-pressed="false" aria-label="Mostrar contraseña" title="Mostrar contraseña">' + icon('ojo') + '</button></div>' +
      '<div class="btns"><button class="btn red" type="submit"' + (S.busy ? ' disabled' : '') + '>Entrar</button></div>' + (S.loginErr ? '<p class="err" role="alert">' + esc(S.loginErr) + '</p>' : '') + '</form></div>';
  }

  /* ================= render ================= */
  let rq = false, deferred = false;
  function editing() {
    const ae = document.activeElement;
    return ae && ae.closest && ae.closest('#main,#sheet') && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && !['checkbox', 'file', 'radio'].includes(ae.type);
  }
  function scheduleRender() {
    if (rq) return; rq = true;
    requestAnimationFrame(() => { rq = false; if (editing()) { deferred = true; renderChrome(); return; } render(true); });
  }
  document.addEventListener('focusout', () => { if (deferred) setTimeout(() => { if (!editing() && deferred) { deferred = false; render(true); } }, 0); });
  /* Cuando la pantalla se redibuja sola (llegan datos de otro jugador), lo que estabas escribiendo no se pierde. */
  function formSnapshot(root) {
    const keep = {};
    for (const el of root.querySelectorAll('input[id],select[id],textarea[id]')) {
      if (el.type === 'checkbox') { if (el.checked !== el.defaultChecked) keep[el.id] = { c: el.checked }; continue; }
      if (el.type === 'file' || el.type === 'radio') continue;
      const def = el.tagName === 'SELECT' ? ((el.querySelector('option[selected]') || el.options[0] || {}).value) : el.defaultValue;
      if (el.value !== def) keep[el.id] = { v: el.value };
    }
    for (const el of root.querySelectorAll('input[type=radio][name]:checked')) if (!el.defaultChecked) keep['radio:' + el.name] = { r: el.value };
    return keep;
  }
  function formRestore(root, keep) {
    for (const id in keep) {
      const k = keep[id];
      if (k.r != null) { const el = root.querySelector('input[type=radio][name="' + id.slice(6) + '"][value="' + k.r + '"]'); if (el) el.checked = true; continue; }
      const el = document.getElementById(id); if (!el || !root.contains(el)) continue;
      if (k.c != null) el.checked = k.c;
      else if (el.tagName !== 'SELECT' || Array.from(el.options).some(o => o.value === k.v)) el.value = k.v;
    }
  }
  function render(keepForm) {
    CH.clear();
    renderChrome();
    const main = $('#main');
    const keep = keepForm ? formSnapshot(main) : null;
    let h;
    if (S.mode === 'loading') h = loadingHTML(S.timeout ? 'La bolsa todavía no responde. Puede ser la conexión: los datos van a aparecer apenas llegue la señal.' : 'Conectando con la bolsa de Night City…');
    else if (S.mode === 'login') h = viewLogin();
    else if (S.mode === 'fatal') h = '<div class="gate"><h1 class="h1">No pudimos abrir la bolsa</h1><p>' + esc(S.err) + '</p><div class="btns" style="justify-content:center"><button class="btn red" data-act="reload">Reintentar</button></div></div>';
    else if (!S.mLoaded) h = loadingHTML(S.timeout ? 'La bolsa todavía no responde. Los datos pueden estar desactualizados o tardar en llegar.' : 'Conectando con la bolsa de Night City…');
    else if (S.err && !S.market) h = '<div class="gate"><h1 class="h1">No pudimos leer la bolsa</h1><p>' + esc(S.err) + '</p></div>';
    else if (!S.market || NC.isLegacy(S.market)) h = viewInit();
    else {
      if (S.tab === 'mano-negra' && !S.me.owner) S.tab = 'mercado';
      h = S.tab === 'tele' ? viewTele() : S.tab === 'noticiero' ? viewNoticiero() : S.tab === 'cuenta' ? viewCuenta() : S.tab === 'historial' ? viewHistorial() : S.tab === 'ranking' ? viewRanking() : S.tab === 'afics' ? (window.AFICS ? AFICS.tabHTML() : '') : S.tab === 'mano-negra' ? (S.asPlayer ? '<div class="gate"><h1 class="h1">Estás viendo como jugador</h1><div class="btns" style="justify-content:center"><button class="btn yel" data-act="as-player">Volver a la Mano Negra</button></div></div>' : viewMano()) : viewMercado();
    }
    document.body.classList.toggle('tele', S.tab === 'tele' && !!S.market);
    main.innerHTML = h;
    if (keep) formRestore(main, keep);
    if (S.tab === 'tele') teleRoll();
    renderSheet();
    mountCharts();
    if (window.AFICS) AFICS.afterRender();
  }

  /* ================= acciones de la Mano Negra ================= */
  /* ================= la mesa: jugadas y eventos ================= */
  const PLAY_KEYS = ['w', 'kind', 'skill', 'target', 'dir', 'stat', 'lvl', 'd10', 'luck', 'st', 't'];
  const fullPlay = p => { const o = {}; for (const k of PLAY_KEYS) o[k] = p && p[k] != null ? p[k] : null; return o; };
  const exName = id => NC.EXCHANGES[id] ? NC.EXCHANGES[id].nombre : id;
  const targetName = p => {
    const K = NC.PLAYS[p.kind] || {};
    if (K.target === 'corp') { const c = S.market.corps[p.target]; return c ? c.short : p.target; }
    return exName(p.target);
  };
  const skillOf = p => { const K = NC.PLAYS[p.kind]; const s = K && K.skills.find(x => x[0] === p.skill); return s ? s[1] + ' + ' + s[2] : ''; };
  /* Jugadas cargadas para la semana w, con su resultado ya calculado. */
  function playsFor(w, onlyOk) {
    const out = [];
    for (const id of Object.keys(S.accounts)) {
      const a = S.accounts[id], p = a.play;
      if (!p || p.w !== w || !NC.PLAYS[p.kind]) continue;
      if (onlyOk && p.st !== 'ok') continue;
      out.push({ acc: id, name: accName(id, a), kind: p.kind, skill: p.skill, target: p.target, dir: p.dir, st: p.st, play: p, res: NC.playResult(p, S.market) });
    }
    return out;
  }
  /* Lo que la mesa le agrega a la tirada de la próxima semana. */
  function tableOptsFor(m) {
    const w = m.week + 1;
    const events = (S.table.events || []).map(e => ({ target: e.target, imp: e.imp, title: e.title || '', text: e.text || '' }));
    const plays = playsFor(w, true).map(p => ({ acc: p.acc, name: p.name, kind: p.kind, target: p.target, dir: p.dir, res: p.res, play: p.play }));
    const o = NC.tableOpts(m, events, plays.map(p => p.play));
    o.table = { events, plays: plays.map(p => ({ acc: p.acc, name: p.name, kind: p.kind, target: p.target, dir: p.dir, res: p.res })), pj: pjFor(m) };
    return o;
  }
  /* Lo que hicieron los inversores de la mesa en la semana: compras o ventas grandes y quién ganó o perdió más. */
  function pjFor(m) {
    const whales = [], wk = [];
    for (const id of Object.keys(S.accounts)) {
      const a = S.accounts[id], tot = Math.max(1, NC.totalValue(a, m)), by = {};
      for (const l of a.log || []) if (l.w === m.week && (l.k === 'C' || l.k === 'V') && !l.by && !l.auto && m.corps[l.id]) { const key = l.k + l.id; by[key] = by[key] || { side: l.k, corp: m.corps[l.id].short, ed: 0 }; by[key].ed += Math.abs(l.ed || 0); }
      for (const k in by) if (by[k].ed >= 1000 || by[k].ed >= 0.25 * tot) whales.push(by[k]);
      const vh = vhOf(a);
      if (vh.length > 1 && vh[vh.length - 2][1] > 0 && vh[vh.length - 1][0] === m.week) wk.push({ name: accName(id, a), r: vh[vh.length - 1][1] / vh[vh.length - 2][1] - 1 });
    }
    whales.sort((x, y) => y.ed - x.ed);
    wk.sort((x, y) => y.r - x.r);
    return { whales: whales.slice(0, 2), hot: wk.length && wk[0].r >= 0.05 ? wk[0] : null, cold: wk.length > 1 && wk[wk.length - 1].r <= -0.1 ? wk[wk.length - 1] : null };
  }
  /* Manda a cada jugador lo que averiguó (Leer una bolsa / Auditar una corpo) según el borrador. */
  async function sendIntel(d) {
    const rng = NC.makeRng(d.newsSeed || 1);
    for (const p of playsFor(d.week, true)) {
      const text = NC.playIntel(p.play, p.res, S.market, d, rng);
      const intel = { w: d.week, text: text || '' };
      if (text || (S.accounts[p.acc].intel && S.accounts[p.acc].intel.w === d.week)) { try { await dupd('accounts/' + p.acc, { intel }); } catch (e) { } }
    }
  }
  /* Cierra la semana de todas las cuentas: quiebras, dividendos, órdenes, intereses y cobradores.
     Si hubo cobradores, lo agrega al noticiero (sin nombres) y a los ganchos (con nombres). */
  function settleAll(accs, st, d) {
    const out = {}, hit = [];
    for (const id of Object.keys(accs)) {
      const z = NC.settleAccount(accs[id], st, d);
      z.a.vh = cleanVh(z.a.vh, d.week - 1).concat([[d.week, NC.totalValue(z.a, st)]]).slice(-260);
      out[id] = z.a;
      if (z.notes.some(x => x.k === 'margin')) hit.push(accName(id, accs[id]));
    }
    if (hit.length && d.news) {
      d.news.items = (d.news.items || []).concat([{ k: 'cob', tag: 'La calle', title: 'Los cobradores salieron a trabajar', body: (hit.length === 1 ? 'Un inversor' : hit.length + ' inversores') + ' de la ciudad se quedaron sin margen y los cobradores de un fixer de Heywood pasaron a buscar lo suyo. Vendieron lo que había que vender y se cobraron la visita.' }]);
      d.hooks = (d.hooks || []).concat(hit.map(nm => 'Los cobradores le vaciaron la cuenta a ' + nm + ', pero la deuda no se termina ahí: el fixer quiere un favor para dejarlo en paz.'));
    }
    return out;
  }
  const accPatch = a => ({ ed: a.ed, pos: a.pos || {}, log: a.log || [], vh: a.vh || [], loan: a.loan || 0, orders: a.orders || [] });
  async function clearTable() { try { await dset('gm/table', { events: [] }); } catch (e) { } }

  function playLine(p) {
    const K = NC.PLAYS[p.kind], r = p.res;
    let fx = '';
    if (K.dir) fx = r.netwatch ? 'Netwatch lo detecta' : r.mod ? sign(r.mod) + ' al d60 de ' + exName(p.target) : 'sin efecto';
    else fx = r.intel === 'false' ? 'le pasan un dato falso' : r.intel ? (r.intel === 'exact' ? 'dato exacto' : 'dato cierto') : 'no averigua nada';
    return '<b>' + esc(K.nombre) + '</b> · ' + esc(targetName(p)) + (K.dir ? (p.dir === 'down' ? ' ↓' : ' ↑') : '') + '<br><small class="sub">' + esc(skillOf(p)) + ': ' + r.total + ' contra DV ' + r.dv + ' → ' + esc(r.outName) + ', ' + esc(fx) + '</small>';
  }
  function tablePanel() {
    const m = S.market, w = m.week + 1, plays = playsFor(w);
    let h = '<section class="panel mn" id="p-table"><h2 class="h2">La mesa · semana ' + w + '</h2><p class="sub">Lo que pase en la partida y las jugadas de los jugadores se suman a la tirada.' +
      (S.draft ? ' <b>Ya tenés un borrador:</b> para que cuente lo que cambies acá, tocá «Volver a tirar».' : '') + '</p>';
    const open = m.cfg.plays !== false;
    h += '<div class="ph"><h3 class="h3">Jugadas de los jugadores</h3><button class="btn sm' + (open ? '' : ' yel') + '" data-act="plays-toggle">' + (open ? 'Cerrar jugadas' : 'Abrir jugadas') + '</button></div>' + (open ? '' : '<p class="hint">Las jugadas están cerradas: los jugadores no pueden mandar nuevas.</p>');
    if (!plays.length) h += '<p class="hint">Nadie cargó una jugada para esta semana. Los jugadores la cargan desde «Mi cuenta».</p>';
    else {
      h += '<ul class="plays">' + plays.map(p => '<li><div><span class="who">' + esc(p.name) + '</span> ' + playLine(p) + '</div><div class="btns">' +
        (p.st === 'ok' ? '<span class="pill up-p">Aprobada</span><button class="btn sm ghost" data-act="play-no" data-id="' + esc(p.acc) + '">Rechazar</button>'
          : p.st === 'no' ? '<span class="pill">Rechazada</span><button class="btn sm ghost" data-act="play-ok" data-id="' + esc(p.acc) + '">Aprobar</button>'
            : '<button class="btn sm red" data-act="play-ok" data-id="' + esc(p.acc) + '">Aprobar</button><button class="btn sm ghost" data-act="play-no" data-id="' + esc(p.acc) + '">Rechazar</button>') +
        '</div></li>').join('') + '</ul>';
      const o = NC.tableOpts(m, [], playsFor(w, true).map(p => p.play));
      const net = NC.EX_IDS.filter(id => o.exMods[id]).map(id => exName(id) + ' ' + sign(o.exMods[id][0].v));
      h += '<p class="hint">' + (net.length ? 'Las aprobadas suman: ' + esc(net.join(' · ')) + '. ' : '') + 'Entre todas, las jugadas mueven una bolsa como mucho ' + NC.PLAY_CAP + ' puntos por semana.</p>';
    }
    h += '<h3 class="h3">Eventos de la partida</h3>';
    const evs = S.table.events || [];
    if (evs.length) h += '<ul class="plays">' + evs.map((e, i) => {
      const [kind, id] = String(e.target).split(':'), lv = NC.EVT_LV[String(e.imp)] || {};
      const tn = kind === 'corp' ? (m.corps[id] ? m.corps[id].short : id) : 'Toda ' + (/^Bolsa/.test(exName(id)) ? 'la ' : 'el ') + exName(id);
      return '<li><div><b>' + esc(tn) + '</b> · <span class="' + (Number(e.imp) < 0 ? 'down' : 'up') + '">' + esc(lv.nombre || '') + '</span>' + (e.title ? '<br><small class="sub">' + esc(e.title) + '</small>' : '') + '</div><div class="btns"><button class="btn sm ghost" data-act="evt-del" data-id="' + i + '">Quitar</button></div></li>';
    }).join('') + '</ul>';
    h += '<form id="f-evt"><p class="hint">Lo que hicieron los PJ (o les hicieron) y debería pegarle a una corpo o a una bolsa. Sale como «Último momento» en el noticiero.</p><div class="row"><div><label class="f" for="ev-tg">A quién le pega</label><select id="ev-tg" required>' +
      NC.EX_IDS.map(x => '<optgroup label="' + esc(exName(x)) + '"><option value="ex:' + x + '">Toda ' + (/^Bolsa/.test(exName(x)) ? 'la ' : 'el ') + esc(exName(x)) + '</option>' + corpsOf(x).map(k => '<option value="corp:' + esc(k) + '">' + esc(m.corps[k].short) + '</option>').join('') + '</optgroup>').join('') +
      '</select></div><div><label class="f" for="ev-imp">Intensidad</label><select id="ev-imp">' + ['-3', '-2', '-1', '1', '2', '3'].map(k => '<option value="' + k + '"' + (k === '-2' ? ' selected' : '') + '>' + NC.EVT_LV[k].nombre + ' (' + (Number(k) < 0 ? 'baja' : 'sube') + ')</option>').join('') + '</select></div></div>' +
      '<label class="f" for="ev-t">Titular (opcional)</label><input type="text" id="ev-t" maxlength="120" placeholder="Por ejemplo: Volaron el depósito de {corp} en {barrio}">' +
      '<label class="f" for="ev-x">Qué pasó (opcional)</label><textarea id="ev-x" maxlength="600" placeholder="Si lo dejás vacío, Lola lo cuenta a su manera."></textarea>' +
      '<div class="btns"><button class="btn" type="submit">Agregar evento</button></div><p class="hint">Una corpo: golpe leve, fuerte o brutal es más o menos 5, 12 o 25 % extra en la semana. Una bolsa entera: 5, 10 o 15 puntos al d60.</p></form>';
    return h + '</section>';
  }

  /* ---- el fixer: préstamos y órdenes ---- */
  /* La cuenta como cuenta de banco: el jugador carga lo que gana o gasta en la partida.
     Pacto de caballeros: cada movimiento queda con su concepto y la Mano Negra lo ve. */
  function bankPanel(a) {
    if (S.market.cfg.bank === false) return '';
    let h = '<div class="panel" id="p-bank"><h2 class="h3" style="margin-top:0">Banco</h2>' +
      '<p class="sub">Cargá lo que cobrás o gastás en la partida: la paga de un trabajo, el equipo que compraste, el alquiler. Pacto de caballeros: solo lo que corresponde. Cada movimiento queda en tu lista con su concepto y la Mano Negra lo ve.</p>' +
      '<form id="f-bank"><fieldset class="seg-f"><legend>Tipo</legend><label class="chk"><input type="radio" name="bk-k" value="E" checked> Ingreso</label><label class="chk"><input type="radio" name="bk-k" value="W"> Egreso</label></fieldset>' +
      '<div class="row"><div><label class="f" for="bk-ed">Monto (Ed)</label><input type="number" id="bk-ed" min="0.01" step="0.01" inputmode="decimal" required></div>' +
      '<div><label class="f" for="bk-note">Concepto</label><input type="text" id="bk-note" maxlength="80" placeholder="Ej.: paga del trabajo para Rogue" required></div></div>' +
      (S.bankErr ? '<p class="err" role="alert">' + esc(S.bankErr) + '</p>' : '') +
      '<div class="btns"><button class="btn red" type="submit">Registrar</button></div></form>';
    return h + '</div>';
  }
  function loanPanel(a) {
    const m = S.market, L = NC.loanCfg(m), debt = Number(a.loan) || 0, room = NC.loanRoom(a, m);
    if (!L.on && !debt) return '';
    let h = '<div class="panel" id="p-loan"><h2 class="h3" style="margin-top:0">Préstamo del fixer</h2>';
    h += L.on ? '<p class="sub">Un fixer de Heywood te presta hasta el ' + Math.round(L.max * 100) + ' % de lo que vale tu cuenta. Cobra ' + String(NC.round2(L.rate * 100)).replace('.', ',') + ' % por semana. Si la deuda pasa del ' + Math.round(L.call * 100) + ' % de lo que vale tu cuenta, manda a los cobradores: venden lo tuyo y se quedan con un ' + Math.round(L.fee * 100) + ' % de comisión.</p>'
      : '<p class="sub">La Mano Negra cerró los préstamos: no podés pedir más, pero tu deuda sigue cobrando ' + String(NC.round2(L.rate * 100)).replace('.', ',') + ' % por semana hasta que la devuelvas.</p>';
    h += '<div class="kpis sm"><div class="kpi"><small>Deuda</small><b class="num' + (debt ? ' down' : '') + '">' + esc(NC.money(debt)) + '</b></div>' + (L.on ? '<div class="kpi"><small>Te presta hasta</small><b class="num">' + esc(NC.money(room)) + '</b></div>' : '') + '</div>';
    h += '<form id="f-loan" class="inline"><label class="f" for="ln-amt" style="margin:0;align-self:center">Monto</label><input type="number" id="ln-amt" min="1" step="1" inputmode="decimal" style="max-width:140px" required>' +
      (L.on ? '<button class="btn" type="submit" data-way="borrow">Pedir</button>' : '') + (debt ? '<button class="btn" type="submit" data-way="repay">Devolver</button>' : '') + '</form>';
    return h + '</div>';
  }
  function ordersPanel(a) {
    const m = S.market, os = a.orders || [];
    let h = '<div class="panel" id="p-orders"><h2 class="h3" style="margin-top:0">Órdenes automáticas</h2>';
    if (!os.length) return h + '<p class="sub">No tenés órdenes. Las cargás desde la ficha de cada corpo, en el Mercado: se ejecutan solas cuando la Mano Negra publica la semana.</p></div>';
    h += '<ul class="plays">' + os.map((o, i) => { const c = m.corps[o.id]; return '<li><div><b>' + esc(c ? c.short : o.id) + '</b> · ' + esc(NC.ORDER_T[o.type] + ' ' + NC.money(o.px)) + ' · ' + NC.num0(o.q) + ' títulos<br><small class="sub">Hoy cotiza a ' + esc(c ? NC.money(c.price) : '—') + '</small></div><div class="btns"><button class="btn sm ghost" data-act="order-del" data-id="' + i + '">Cancelar</button></div></li>'; }).join('') + '</ul>';
    return h + '<p class="hint">Se ejecutan a precio de mercado al cierre de la semana, si se cumple la condición y te alcanza.</p></div>';
  }

  /* ---- jugada del jugador, desde «Mi cuenta» ---- */
  function playPanel(id, a) {
    const m = S.market, w = m.week + 1, p = a.play && a.play.w === w ? a.play : null;
    let h = '<div class="panel" id="p-play"><h2 class="h3" style="margin-top:0">Tu jugada para la semana ' + w + '</h2>';
    if (a.intel && a.intel.w === w && a.intel.text) h += '<p class="intel">' + esc(a.intel.text) + '</p>';
    if (p && NC.PLAYS[p.kind]) {
      const r = NC.playResult(p, m), K = NC.PLAYS[p.kind];
      h += '<p>' + playLine({ kind: p.kind, target: p.target, dir: p.dir, skill: p.skill, res: r }) + '</p>';
      h += '<p class="sub">' + (p.st === 'ok' ? 'La Mano Negra la aprobó. ' + (K.dir ? 'Se aplica cuando tire la semana.' : 'El dato te llega acá cuando tire la semana.') : p.st === 'no' ? 'La Mano Negra la rechazó.' : 'Esperando a que la Mano Negra la apruebe.') + '</p>';
      if (p.st !== 'ok') h += '<div class="btns"><button class="btn sm ghost" data-act="play-del">Retirar jugada</button></div>';
      return h + '</div>';
    }
    if (m.cfg.plays === false) return h + '<p class="sub">La Mano Negra cerró las jugadas por ahora. Cuando las abra, vas a poder mandar tu tirada desde acá.</p></div>';
    const kind = NC.PLAYS[S.plKind] ? S.plKind : 'mover', K = NC.PLAYS[kind];
    h += '<p class="sub">Tirás en la mesa: estadística + habilidad + 1d10. Cargá los números y la Mano Negra la aprueba. Una jugada por semana.</p>';
    h += '<form id="f-play"><label class="f" for="pl-kind">Qué querés hacer</label><select id="pl-kind">' + Object.keys(NC.PLAYS).map(k => '<option value="' + k + '"' + (k === kind ? ' selected' : '') + '>' + esc(NC.PLAYS[k].nombre) + '</option>').join('') + '</select>' +
      '<p class="hint">' + esc(K.desc) + '</p><div class="row"><div><label class="f" for="pl-skill">Habilidad</label><select id="pl-skill">' + K.skills.map(s => '<option value="' + s[0] + '">' + esc(s[1] + ' + ' + s[2]) + '</option>').join('') + '</select></div>' +
      '<div><label class="f" for="pl-tg">' + (K.target === 'corp' ? 'Corpo' : 'Bolsa') + '</label><select id="pl-tg">' + (K.target === 'corp' ? m.order.filter(k => m.corps[k] && !m.corps[k].off).map(k => '<option value="' + esc(k) + '">' + esc(m.corps[k].short) + '</option>') : NC.EX_IDS.map(x => '<option value="' + x + '">' + esc(exName(x)) + '</option>')).join('') + '</select></div></div>' +
      (K.dir ? '<fieldset class="seg-f"><legend>Para dónde</legend><label class="chk"><input type="radio" name="pl-dir" value="up" checked> Que suba</label><label class="chk"><input type="radio" name="pl-dir" value="down"> Que baje</label></fieldset>' : '') +
      '<div class="row4"><div><label class="f" for="pl-stat">Estadística</label><input type="number" id="pl-stat" min="1" max="10" required inputmode="numeric"></div><div><label class="f" for="pl-lvl">Habilidad</label><input type="number" id="pl-lvl" min="0" max="10" required inputmode="numeric"></div>' +
      '<div><label class="f" for="pl-d10">Tu 1d10</label><input type="number" id="pl-d10" min="1" max="10" required inputmode="numeric"></div><div><label class="f" for="pl-luck">Suerte gastada</label><input type="number" id="pl-luck" min="0" max="10" value="0" inputmode="numeric"></div></div>' +
      '<p class="hint">Dificultad: 15, o 17 contra Arasaka y Militech' + (K.dvPlus ? ', más ' + K.dvPlus + ' por hackear' : '') + '. Un 10 en el dado es crítico y un 1 es pifia.</p>' +
      '<div class="btns"><button class="btn red" type="submit">Mandar jugada</button></div></form>';
    return h + '</div>';
  }

  function weekDocOf(d, undo) {
    const ex = {};
    for (const id of NC.EX_IDS) { const x = d.ex[id]; ex[id] = { n: x.n, mods: x.mods, tot: x.tot, e: x.e, b: x.b, int: x.int, ev: x.ev, from: x.from, to: x.to, pw: x.pw, R: x.R, prev: x.prev, level: x.level, pend: x.pend, pendWhy: x.pendWhy }; }
    const corps = {};
    for (const k in d.corps) { const o = d.corps[k]; corps[k] = { n: o.n, r: o.r, prev: o.prev, price: o.price, fac: o.fac || 0, riv: o.riv || 0, evt: o.evt || 0 }; }
    return { n: d.week, date: d.date, ex, corps, faction: d.faction || null, links: d.links || [], table: d.table || null, news: d.news, edited: !!d.edited, undo, pub: Date.now() };
  }
  function buildDraft(m, opts) {
    const d = NC.simulateWeek(m, opts || {});
    d.table = (opts && opts.table) || null;
    const nw = NC.News.compose(m, d);
    d.hooks = nw.hooks; delete nw.hooks; d.news = nw;
    return d;
  }
  async function writeOps(ops, onProg) {
    if (S.db.batchWrite) return S.db.batchWrite(ops, onProg);
    for (let i = 0; i < ops.length; i++) {
      const o = ops[i];
      if (o.op === 'delete') await ddel(o.path); else if (o.op === 'update') await dupd(o.path, o.data); else await dset(o.path, o.data);
      if (onProg && ((i + 1) % 5 === 0 || i + 1 === ops.length)) onProg(i + 1, ops.length);
    }
  }
  /* Arma un mercado nuevo con «pre» semanas simuladas. o.wipe borra antes semanas y noticieros;
     o.resetVh reinicia el historial de valor de las cuentas. Tira error si algo falla. */
  async function openMarket(pre, start, startEd, o) {
    o = o || {};
    pre = Math.max(NC.MIN_PRE, Math.min(104, Math.round(pre) || NC.MIN_PRE));
    if (o.wipe) {
      step('Borrando semanas y noticieros…');
      const del = [];
      for (const coll of ['weeks', 'gm']) { const q = await S.db.collection(coll).get(); for (const dd of q.docs) if (!isAficsDoc(coll + '/' + dd.id)) del.push({ op: 'delete', path: coll + '/' + dd.id }); }
      if (del.length) await writeOps(del, prog('Borrando semanas y noticieros'));
      S.draft = null; S.draftDirty = false;
    }
    let st = NC.initialState({ start, cfg: Object.assign({}, o.cfg || {}, { startEd }) });
    const rng = NC.makeRng();
    const docs = [];
    for (let i = 0; i < pre; i++) {
      if (i % 4 === 0) { step('Simulando la historia: semana ' + (i + 1) + ' de ' + pre); await nextFrame(); }
      const d = buildDraft(st, { rng });
      const r = NC.applyDraft(st, d);
      docs.push([weekDocOf(d, r.undo), d.hooks]);
      st = r.state;
    }
    const ops = [];
    for (const w of docs) { ops.push({ op: 'set', path: 'weeks/' + wid(w[0].n), data: w[0] }); ops.push({ op: 'set', path: 'gm/' + wid(w[0].n), data: { n: w[0].n, hooks: w[1] || [] } }); }
    ops.push({ op: 'set', path: 'market/state', data: st });
    if (o.resetVh) for (const id of Object.keys(S.accounts)) ops.push({ op: 'update', path: 'accounts/' + id, data: { vh: [[st.week, NC.totalValue(S.accounts[id], st)]] } });
    step('Guardando ' + ops.length + ' documentos…');
    await writeOps(ops, prog('Guardando'));
    return st;
  }
  async function initMarket(pre, start, startEd) {
    const old = S.market && NC.isLegacy(S.market) ? S.market : null;
    await busy(old ? 'Reabriendo la bolsa…' : 'Abriendo la bolsa…', async () => {
      try {
        const st = await openMarket(pre, start, startEd, { cfg: old ? old.cfg : {}, wipe: !!old, resetVh: !!old });
        toast('La bolsa abrió en la semana ' + st.week + '.');
      } catch (e) { toast(errMsg(e)); }
    });
    render();
  }
  async function fastForward(n) {
    const m = S.market;
    n = Math.max(1, Math.min(104, Math.round(n) || 0)); S.ffN = n;
    if (!(await ask({ title: 'Adelantar ' + n + (n === 1 ? ' semana' : ' semanas'), text: 'Se tiran y se publican las semanas ' + (m.week + 1) + ' a ' + (m.week + n) + ', cada una con su noticiero. En el medio nadie opera: las carteras quedan como están y su valor se actualiza semana a semana.' + (S.draft ? ' El borrador actual se descarta.' : ''), ok: 'Adelantar' }))) return;
    clearTimeout(draftT);
    await busy('Adelantando ' + n + (n === 1 ? ' semana…' : ' semanas…'), async () => {
      try {
        let st = clone(m);
        const rng = NC.makeRng(), ops = [];
        let accs = clone(S.accounts);
        for (let i = 0; i < n; i++) {
          if (i % 4 === 0) { step('Simulando la semana ' + (m.week + i + 1) + ' (' + (i + 1) + ' de ' + n + ')'); await nextFrame(); }
          const d = buildDraft(st, Object.assign({ rng }, i === 0 ? tableOptsFor(st) : {})), r = NC.applyDraft(st, d);
          accs = settleAll(accs, r.state, d);
          ops.push({ op: 'set', path: 'weeks/' + wid(d.week), data: weekDocOf(d, r.undo) });
          ops.push({ op: 'set', path: 'gm/' + wid(d.week), data: { n: d.week, hooks: d.hooks || [] } });
          st = r.state;
        }
        ops.push({ op: 'set', path: 'market/state', data: st });
        if (S.draft) ops.push({ op: 'delete', path: 'gm/draft' });
        for (const id in accs) ops.push({ op: 'update', path: 'accounts/' + id, data: accPatch(accs[id]) });
        step('Guardando ' + ops.length + ' documentos…');
        await writeOps(ops, prog('Guardando'));
        await clearTable();
        S.draft = null; S.draftDirty = false; S.market = normalizeMarket(st); selectWeek(st.week);
        toast('Listo: la bolsa avanzó a la semana ' + st.week + '.');
      } catch (e) { toast(errMsg(e)); }
    });
    render();
  }
  async function generate() {
    const m = S.market, force = {}, extra = {};
    for (const id of NC.EX_IDS) {
      const f = parseNum(($('#g-f-' + id) || {}).value), x = parseNum(($('#g-x-' + id) || {}).value);
      if (f >= 1 && f <= 60) force[id] = Math.round(f);
      if (isFinite(x) && x) extra[id] = Math.max(-20, Math.min(20, Math.round(x)));
    }
    await saveNewDraft(buildDraft(m, Object.assign({ force, extra }, tableOptsFor(m))));
  }
  async function saveNewDraft(d) {
    await busy('Guardando el borrador…', async () => {
      try { S.draft = d; S.draftDirty = false; await dset('gm/draft', clone(d)); step('Pasando datos a los jugadores…'); await sendIntel(d); } catch (e) { toast(errMsg(e)); }
    }, true);
    render();
  }
  let draftT = null;
  function draftChanged() {
    S.draftDirty = true; S.draft.edited = true;
    clearTimeout(draftT);
    draftT = setTimeout(async () => {
      const d = clone(S.draft);
      try { await dset('gm/draft', d); if (JSON.stringify(d) === JSON.stringify(S.draft)) S.draftDirty = false; } catch (e) { toast(errMsg(e)); }
    }, 900);
  }
  function setPath(o, path, v) {
    const ks = path.split('.');
    let t = o;
    for (let i = 0; i < ks.length - 1; i++) { t = t[/^\d+$/.test(ks[i]) ? Number(ks[i]) : ks[i]]; if (t == null) return; }
    t[/^\d+$/.test(ks[ks.length - 1]) ? Number(ks[ks.length - 1]) : ks[ks.length - 1]] = v;
  }
  function onDraftInput(el) {
    const d = S.draft, m = S.market; if (!d) return;
    if (el.dataset.dx === 'R') {
      const id = el.dataset.ex, x = d.ex[id];
      let nr = parseNum(el.value) / 100;
      if (!isFinite(nr)) return;
      nr = Math.max(NC.MIN_R, nr);
      const dR = nr - x.R; x.R = nr;
      for (const k in d.corps) {
        const c = m.corps[k], o = d.corps[k]; if (!c || o.manual) continue;
        let delta = 0;
        if (c.special === 'trauma') { if (c.ex === id && o.r < 0) delta = 0.4 * dR; }
        else delta = c.ex === id ? (c.beta == null ? 1 : c.beta) * dR : (c.xb || 0) * dR / Math.max(1, NC.EX_IDS.length - 1);
        if (delta) o.r = Math.max(-0.75, o.r + delta);
      }
      NC.recalc(m, d); refreshDraftNumbers(el); d.numsEdited = true;
    } else if (el.dataset.dx === 'to') {
      d.ex[el.dataset.ex].to = el.value;
    } else if (el.dataset.dc) {
      const o = d.corps[el.dataset.dc], v = parseNum(el.value) / 100;
      if (!isFinite(v) || !o) return;
      o.r = Math.max(-0.95, v); o.manual = true; d.numsEdited = true;
      NC.recalc(m, d); refreshDraftNumbers(el);
    } else if (el.dataset.dn) setPath(d, el.dataset.dn, el.value);
    draftChanged();
  }
  function refreshDraftNumbers(src) {
    const d = S.draft;
    for (const id of NC.EX_IDS) { const t = $('#lv-' + id); if (t) t.textContent = NC.num2(d.ex[id].level); }
    for (const k in d.corps) {
      const t = document.getElementById('pr-' + k); if (t) t.textContent = NC.num2(d.corps[k].price);
      const inp = $('input[data-dc="' + CSS.escape(k) + '"]');
      if (inp && inp !== src) inp.value = (d.corps[k].r * 100).toFixed(2);
    }
  }
  async function publish() {
    const m = S.market, d = clone(S.draft);
    if (!d || d.week !== m.week + 1) { toast('El borrador no corresponde a la semana siguiente.'); return; }
    clearTimeout(draftT);
    if (!(await ask({ title: 'Publicar la semana ' + d.week, text: 'Los precios cambian para todos y el noticiero queda a la vista de la mesa.' + (d.numsEdited ? ' Ojo: cambiaste porcentajes y los textos todavía mencionan los números de la tirada original. Si querés, cancelá y tocá «Reescribir con los números nuevos».' : ''), ok: 'Publicar' }))) return;
    await busy('Publicando la semana ' + d.week + '…', async () => {
      try {
        NC.recalc(m, d);
        const r = NC.applyDraft(m, d);
        const accs = settleAll(clone(S.accounts), r.state, d);
        step('Guardando el noticiero…');
        await dset('weeks/' + wid(d.week), weekDocOf(d, r.undo));
        await dset('gm/' + wid(d.week), { n: d.week, hooks: d.hooks || [] });
        step('Actualizando los precios…');
        await dset('market/state', r.state);
        const ids = Object.keys(S.accounts);
        for (let i = 0; i < ids.length; i++) {
          const id = ids[i];
          step('Actualizando carteras: ' + (i + 1) + ' de ' + ids.length);
          try { await dupd('accounts/' + id, accPatch(accs[id])); } catch (e) { }
        }
        await ddel('gm/draft');
        await clearTable();
        S.draft = null; S.draftDirty = false;
        S.market = normalizeMarket(r.state);
        selectWeek(d.week);
        toast('Semana ' + d.week + ' publicada.');
      } catch (e) { toast(errMsg(e)); }
    });
    render();
  }
  async function undoLast() {
    const m = S.market; if (!m.week) return;
    if (!(await ask({ title: 'Deshacer la semana ' + m.week, text: 'Los índices y precios vuelven a la semana ' + (m.week - 1) + ' y se borra el noticiero. Las operaciones de los jugadores no se tocan.', ok: 'Deshacer', danger: true }))) return;
    await busy('Deshaciendo la semana ' + m.week + '…', async () => {
      try {
        const snap = await S.db.doc('weeks/' + wid(m.week)).get();
        const undo = snap.exists ? snap.data().undo : null;
        const ns = NC.undoWeek(m, undo);
        await dset('market/state', ns);
        await ddel('weeks/' + wid(m.week)); await ddel('gm/' + wid(m.week));
        for (const id of Object.keys(S.accounts)) {
          const a = S.accounts[id]; if (!(a.vh || []).some(v => v[0] === m.week)) continue;
          try { await dupd('accounts/' + id, { vh: a.vh.filter(v => v[0] !== m.week) }); } catch (e) { }
        }
        S.market = normalizeMarket(ns); selectWeek(ns.week);
        toast('Semana ' + m.week + ' deshecha.');
      } catch (e) { toast(errMsg(e)); }
    });
    render();
  }
  async function resetMarket() {
    const r = await ask({ title: 'Reiniciar el mercado', text: 'Se borran todas las semanas y noticieros, y las corpos vuelven al catálogo del manual con ' + NC.MIN_PRE + ' semanas de historia nueva. Los ajustes se mantienen.', ok: 'Reiniciar', danger: true, typed: 'REINICIAR', checkbox: 'Vaciar también todas las carteras (vuelven al Ed inicial)' });
    if (!r) return;
    clearTimeout(draftT);
    await busy('Reiniciando el mercado…', async () => {
      try {
        const m = S.market, cfg = clone(m.cfg || {});
        const start = /^(19|2\d)\d{2}-\d{2}-\d{2}$/.test(m.start || '') ? m.start : '2045-01-23';
        const st = await openMarket(NC.MIN_PRE, start, Number(cfg.startEd) || 2000, { cfg, wipe: true, resetVh: !r.cb });
        if (r.cb) {
          const ed = Number(st.cfg.startEd) || 0, ops = [];
          for (const id of Object.keys(S.accounts)) {
            const a = S.accounts[id];
            ops.push({ op: 'set', path: 'accounts/' + id, data: { owner: a.owner || null, alias: a.alias || '', kind: a.kind || (a.owner ? 'jugador' : 'manual'), created: a.created || Date.now(), ed, pos: {}, log: [{ t: Date.now(), w: st.week, k: 'R', ed, note: 'Reinicio del mercado' }], vh: [[st.week, ed]] } });
          }
          if (ops.length) await writeOps(ops, prog('Vaciando carteras'));
        }
        toast('Mercado reiniciado: arranca en la semana ' + st.week + '.');
      } catch (e) { toast(errMsg(e)); }
    });
    render();
  }
  async function saveCfg() {
    const m = clone(S.market), c = m.cfg;
    const num = (id, def) => { const v = parseNum($(id).value); return isFinite(v) ? v : def; };
    c.startEd = Math.max(0, Math.round(num('#cg-start', c.startEd)));
    c.fee = Math.max(0, Math.min(20, num('#cg-fee', c.fee)));
    c.ttT = Math.max(0, Math.min(40, Math.round(num('#cg-tt', c.ttT))));
    c.drift = Math.max(-5, Math.min(5, Math.round(num('#cg-drift', c.drift))));
    c.open = $('#cg-open').checked; c.contagion = $('#cg-cont').checked; c.ipo = $('#cg-ipo').checked; c.plays = $('#cg-plays').checked; c.bank = $('#cg-bank').checked;
    c.loanOn = $('#cg-loan').checked;
    c.loanMax = Math.max(0, Math.min(3, num('#cg-lmax', 50) / 100));
    c.loanRate = Math.max(0, Math.min(0.5, num('#cg-lrate', 1.5) / 100));
    c.loanCall = Math.max(0.1, Math.min(5, num('#cg-lcall', 100) / 100));
    c.loanFee = Math.max(0, Math.min(1, num('#cg-lfee', 10) / 100)); c.showPhase = $('#cg-phase').checked;
    const dt = $('#cg-date').value; if (/^\d{4}-\d{2}-\d{2}$/.test(dt)) m.start = dt;
    await busy('Guardando los ajustes…', async () => {
      try { await dset('market/state', m); S.market = normalizeMarket(m); toast('Ajustes guardados.'); } catch (e) { toast(errMsg(e)); }
    }, true);
    render();
  }
  function splitList(v) { return String(v || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 8); }
  async function saveCorp() {
    const m = clone(S.market), f = S.corpForm, isNew = !f.id;
    const val = id => ($(id) ? $(id).value.trim() : '');
    const err = msg => { const e = $('#cf-err'); if (e) e.textContent = msg; };
    const name = val('#cf-name'), short = val('#cf-short'), tk = val('#cf-tk').toUpperCase(), desc = val('#cf-desc');
    if (!name || !short || !desc) return err('Completá nombre, nombre corto y descripción.');
    if (!/^[A-Z0-9.]{2,6}$/.test(tk)) return err('El ticker va de 2 a 6 letras o números (puede llevar punto).');
    if (isNew && Object.values(m.corps).some(c => c.tk === tk)) return err('Ya hay una corpo con ese ticker.');
    const risk = val('#cf-risk');
    let beta = parseNum(val('#cf-beta')), xb = parseNum(val('#cf-xb')), idio = parseNum(val('#cf-idio')) / 100;
    if (risk && NC.RISK[risk]) { beta = NC.RISK[risk].beta; idio = NC.RISK[risk].idio; }
    if (!isFinite(beta)) beta = 1; if (!isFinite(xb)) xb = 0; if (!isFinite(idio)) idio = 0.07;
    const color = val('#cf-color');
    const c = Object.assign(isNew ? {} : m.corps[f.id], {
      name, short, tk, ex: NC.EX_IDS.includes(val('#cf-ex')) ? val('#cf-ex') : 'AME', sector: NC.SECTORS[val('#cf-sector')] ? val('#cf-sector') : 'otro', risk: risk || '',
      sede: val('#cf-sede'), jefe: val('#cf-jefe'), rostro: val('#cf-rostro'), emp: val('#cf-emp'), barrio: val('#cf-barrio'),
      prod: splitList(val('#cf-prod')), act: splitList(val('#cf-act')), rivx: splitList(val('#cf-rivx')),
      riv: $$('[data-riv]').filter(x => x.checked).map(x => x.dataset.riv), desc,
      color: /^#[0-9a-f]{3,8}$/i.test(color) ? color : (f.color || '#7a6a6a'), glyph: val('#cf-glyph') || tk.slice(0, 2),
      beta: Math.max(-1, Math.min(3, beta)), xb: Math.max(-1, Math.min(2, xb)), idio: Math.max(0, Math.min(0.4, idio))
    });
    if ($('#cf-tt') && $('#cf-tt').checked) c.special = 'trauma'; else delete c.special;
    if (f.img) { c.img = f.img; delete c.imgData; } else if (f.imgData) { c.imgData = f.imgData; delete c.img; } else { delete c.img; delete c.imgData; }
    if (isNew) {
      const p0 = parseNum(val('#cf-p0'));
      if (!(p0 > 0)) return err('Poné un precio inicial mayor que cero.');
      let id = tk.toLowerCase().replace(/[^a-z0-9]/g, '') || 'corpo'; while (m.corps[id]) id += 'x';
      Object.assign(c, { id, p0: NC.round2(p0), price: NC.round2(p0), hist: [NC.round2(p0)], listed: m.week, custom: true });
      m.corps[id] = c; m.order.push(id);
    }
    await busy('Guardando la corpo…', async () => {
      try { await dset('market/state', m); S.market = normalizeMarket(m); S.corpForm = null; toast(isNew ? short + ' empieza a cotizar.' : 'Cambios guardados.'); } catch (e) { toast(errMsg(e)); }
    }, true);
    render();
  }
  async function handleImage(file) {
    const msg = t => { const e = $('#cf-imgmsg'); if (e) e.textContent = t; };
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return msg('Usá una imagen PNG, JPG, WEBP o GIF.');
    if (file.size > 20 * 1048576) return msg('La imagen es demasiado grande.');
    msg('Procesando imagen…');
    await busy('Procesando la imagen…', async () => {
      try {
        const blob = await shrink(file, 112);
        const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
        if (data.length > 120000) return msg('La imagen quedó demasiado pesada aun achicada. Probá con otra más simple.');
        S.corpForm.imgData = data; delete S.corpForm.img;
        keepCorpForm(); render(); toast('Imagen cargada. Guardá la corpo para aplicarla.');
      } catch (e) { msg(e && e.code ? errMsg(e) : 'No se pudo procesar la imagen.'); }
    }, true);
  }
  function shrink(file, max) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(img.width * s)); cv.height = Math.max(1, Math.round(img.height * s));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        cv.toBlob(b => b ? res(b) : rej(new Error('canvas')), 'image/png');
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
      img.src = url;
    });
  }
  function keepCorpForm() {
    const f = S.corpForm; if (!f || !$('#f-corp')) return;
    const v = id => $(id) ? $(id).value : undefined;
    Object.assign(f, { name: v('#cf-name'), short: v('#cf-short'), tk: v('#cf-tk'), ex: v('#cf-ex'), sector: v('#cf-sector'), risk: v('#cf-risk'), sede: v('#cf-sede'), jefe: v('#cf-jefe'), rostro: v('#cf-rostro'), emp: v('#cf-emp'), barrio: v('#cf-barrio'), prod: splitList(v('#cf-prod')), act: splitList(v('#cf-act')), rivx: splitList(v('#cf-rivx')), desc: v('#cf-desc'), color: v('#cf-color'), glyph: v('#cf-glyph'), riv: $$('[data-riv]').filter(x => x.checked).map(x => x.dataset.riv) });
    if ($('#cf-p0')) f.p0 = v('#cf-p0');
  }
  async function saveAccEdit() {
    const id = S.editAcc, a = clone(S.accounts[id]), m = S.market; if (!a) return;
    const now = Date.now(), log = a.log || [];
    const ed = parseNum($('#ae-ed').value);
    if (!isFinite(ed) || ed < 0) { toast('El Ed tiene que ser un número de 0 para arriba.'); return; }
    const pos = a.pos || {};
    if (Math.abs(ed - (a.ed || 0)) > 0.004) log.unshift({ t: now, w: m.week, k: 'A', ed: NC.round2(ed - (a.ed || 0)), note: 'Ajuste de Ed', by: 'mn' });
    for (const inp of $$('[data-aq]')) {
      const k = inp.dataset.aq, nq = Math.max(0, Math.floor(parseNum(inp.value) || 0)), p = pos[k] || { q: 0, c: 0 }, oq = p.q || 0;
      if (nq === oq) continue;
      const price = m.corps[k].price;
      p.c = nq > oq ? NC.round2(p.c + (nq - oq) * price) : (oq ? NC.round2(p.c * nq / oq) : 0);
      p.q = nq; pos[k] = p;
      log.unshift({ t: now, w: m.week, k: 'A', id: k, q: nq - oq, p: price, note: 'Ajuste de títulos', by: 'mn' });
    }
    const alias = ($('#ae-alias').value || '').trim().slice(0, 32);
    await busy('Guardando la cuenta…', async () => {
      try { await dupd('accounts/' + id, { ed: NC.round2(ed), pos, log: log.slice(0, 80), alias }); toast('Cuenta actualizada.'); } catch (e) { toast(errMsg(e)); }
    }, true);
  }
  function newAccount(owner, alias, ed, note) {
    const w = S.market ? S.market.week : 0;
    return { owner, alias, kind: owner ? 'jugador' : 'manual', created: Date.now(), ed, pos: {}, log: [{ t: Date.now(), w, k: 'X', ed, note }], vh: [[w, ed]] };
  }

  /* ================= respaldo ================= */
  const COLLS = ['market', 'weeks', 'gm', 'accounts'];
  /* gm/afics_<usuario>: perfil de AFICS (protocolo y memoria). Reiniciar o restaurar no lo borra. */
  const isAficsDoc = p => /^gm\/afics_/.test(p);
  const COLL_NAMES = { market: 'el mercado', weeks: 'las semanas', gm: 'los ganchos', accounts: 'las cuentas' };
  async function readAll() {
    const docs = {};
    for (const c of COLLS) { step('Leyendo ' + COLL_NAMES[c] + '…'); const q = await S.db.collection(c).get(); for (const d of q.docs) docs[c + '/' + d.id] = d.data(); }
    return docs;
  }
  async function exportBackup() {
    await busy('Armando el respaldo…', async () => {
      try {
        const docs = await readAll(), w = S.market ? S.market.week : 0;
        const blob = new Blob([JSON.stringify({ app: 'bolsa-night-city', v: 1, at: new Date().toISOString(), week: w, docs })], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'bolsa-night-city-semana-' + w + '-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        toast('Respaldo descargado: ' + Object.keys(docs).length + ' documentos.');
      } catch (e) { toast(errMsg(e)); }
    });
    render();
  }
  async function restoreBackup(file) {
    if (!file) return;
    let data;
    try { data = JSON.parse(await file.text()); } catch (e) { toast('Ese archivo no es un respaldo válido.'); return; }
    const docs = data && data.app === 'bolsa-night-city' && data.docs && typeof data.docs === 'object' ? data.docs : null;
    const paths = docs ? Object.keys(docs).filter(p => { const s = p.split('/'); return s.length === 2 && COLLS.includes(s[0]) && s[1] && docs[p] && typeof docs[p] === 'object'; }) : [];
    if (!paths.length || !docs['market/state']) { toast('Ese archivo no es un respaldo de la bolsa.'); return; }
    const when = data.at ? new Date(data.at).toLocaleString('es-AR') : 'fecha desconocida';
    if (!(await ask({ title: 'Restaurar el respaldo', text: 'Respaldo del ' + when + ', semana ' + (data.week != null ? data.week : '?') + ', con ' + paths.length + ' documentos. Todo lo que hay ahora en la base (mercado, noticieros, borrador y cuentas) se reemplaza por el respaldo.', ok: 'Restaurar', danger: true, typed: 'RESTAURAR' }))) return;
    await busy('Restaurando el respaldo…', async () => {
      try {
        clearTimeout(draftT);
        const cur = await readAll();
        const ops = Object.keys(cur).filter(p => !paths.includes(p) && !isAficsDoc(p)).map(p => ({ op: 'delete', path: p }))
          .concat(paths.map(p => ({ op: 'set', path: p, data: docs[p] })));
        step('Escribiendo ' + ops.length + ' documentos…');
        await writeOps(ops, prog('Escribiendo'));
        S.draft = null; S.draftDirty = false;
        toast('Respaldo restaurado: semana ' + (docs['market/state'].week || 0) + '.');
      } catch (e) { toast(errMsg(e)); }
    });
    render();
  }

  /* ================= usuarios y sesión ================= */
  /* Nombre para comparar: sin espacios de más, sin mayúsculas ni tildes. */
  const normName = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  /* Id para la base (accounts/<id>): "Miguel Gutiérrez" -> "miguel-gutierrez". */
  const slugName = v => normName(v).replace(/[^a-z0-9._-]+/g, '-').replace(/-+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 40);
  function parseUsers(txt) {
    const out = [], seen = new Set();
    for (const raw of String(txt).replace(/^\uFEFF/, '').split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line[0] === '#') continue;
      const p = line.split(':');
      if (p.length < 2) continue;
      const name = p[0].replace(/\s+/g, ' ').trim().slice(0, 40), id = slugName(name), key = normName(name), pass = p[1].trim(), r = normName(p[2] || '');
      if (!id || !pass || seen.has(id) || /^__.*__$/.test(id)) continue;
      seen.add(id);
      const role = ['mano', 'mano negra', 'mano-negra', 'manonegra', 'admin'].includes(r) ? 'mano' : 'jugador';
      out.push({ id, key, name, pass, role });
    }
    return out;
  }
  async function loadUsers() {
    const r = await fetch('usuarios.txt?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('usuarios.txt respondió ' + r.status);
    return parseUsers(await r.text());
  }
  async function sig(u) {
    const s = u.id + ':' + u.pass + ':' + u.role;
    try {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
    } catch (e) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return 'f' + (h >>> 0).toString(16); }
  }
  async function restoreSession() {
    let ses = null;
    try { ses = JSON.parse(localStorage.getItem('ncx-session') || 'null'); } catch (e) { }
    if (!ses || !ses.u) return null;
    const u = S.users.find(x => x.id === ses.u);
    if (!u || (await sig(u)) !== ses.k) { try { localStorage.removeItem('ncx-session'); } catch (e) { } return null; }
    return u;
  }
  async function login(name, pass) {
    S.loginErr = '';
    try { S.users = await loadUsers(); } catch (e) { }
    const k = normName(name);
    const u = S.users.find(x => x.key === k) || S.users.find(x => x.id === k || x.id === slugName(name));
    if (!u || u.pass !== String(pass || '').trim()) { S.loginErr = 'Usuario o contraseña incorrectos.'; return; }
    try { localStorage.setItem('ncx-session', JSON.stringify({ u: u.id, k: await sig(u) })); } catch (e) { }
    await startSession(u);
  }
  function logout() {
    try { localStorage.removeItem('ncx-session'); localStorage.removeItem('ncx-follow'); } catch (e) { }
    location.hash = ''; location.reload();
  }

  /* ================= eventos ================= */
  document.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-act]');
    if (!b) { if (ev.target === $('#sheet')) { S.sheet = null; renderSheet(); } return; }
    const act = b.dataset.act, id = b.dataset.id;
    if (b.tagName === 'BUTTON' && b.type !== 'submit') ev.preventDefault();
    try {
      switch (act) {
        case 'seen': markSeen(); render(); break;
        case 'plays-toggle': {
          const m = clone(S.market); m.cfg.plays = m.cfg.plays === false;
          await busy(m.cfg.plays ? 'Abriendo las jugadas…' : 'Cerrando las jugadas…', () => dset('market/state', m), true);
          S.market = normalizeMarket(m); render(); break;
        }
        case 'cat-add': case 'cat-all': {
          const m = clone(S.market), ids = act === 'cat-all' ? catalogMissing(m).map(x => x.id) : [id];
          for (const cid of ids) {
            const x = catalogMissing(m).find(z => z.id === cid); if (!x) continue;
            const c = clone(x), p0 = NC.round2(Number(x.p0) || 40);
            Object.assign(c, { p0, price: p0, hist: [p0], listed: m.week });
            m.corps[c.id] = c; m.order.push(c.id);
          }
          await busy(ids.length > 1 ? 'Sumando ' + ids.length + ' corpos…' : 'Sumando la corpo…', () => dset('market/state', m), true);
          S.market = normalizeMarket(m); toast(ids.length > 1 ? 'Sumaste ' + ids.length + ' corpos a la bolsa.' : 'Corpo sumada a la bolsa.'); render(); break;
        }
        case 'tts': speakNews(); break;
        case 'install': if (S.installEv) { const e = S.installEv; S.installEv = null; e.prompt(); try { await e.userChoice; } catch (er) { } render(); } break;
        case 'notif': if ('Notification' in window) { try { await Notification.requestPermission(); } catch (er) { } render(); } break;
        case 'order-del': {
          const aId = myAccId(); if (!aId) break;
          const os = (S.accounts[aId].orders || []).slice(); os.splice(Number(id), 1);
          await busy('Cancelando la orden…', () => dupd('accounts/' + aId, { orders: os }), true);
          break;
        }
        case 'play-ok': case 'play-no': {
          const a = S.accounts[id]; if (!a || !a.play) break;
          const p = fullPlay(Object.assign({}, a.play, { st: act === 'play-ok' ? 'ok' : 'no' }));
          await busy(act === 'play-ok' ? 'Aprobando la jugada…' : 'Rechazando la jugada…', () => dupd('accounts/' + id, { play: p }), true);
          break;
        }
        case 'play-del': {
          const aId = myAccId(); if (!aId) break;
          await busy('Retirando la jugada…', () => dupd('accounts/' + aId, { play: fullPlay({ w: -1 }) }), true);
          break;
        }
        case 'evt-del': {
          const evs = (S.table.events || []).slice(); evs.splice(Number(id), 1);
          await busy('Quitando el evento…', () => dset('gm/table', { events: evs }), true);
          S.table = { events: evs }; render(); break;
        }
        case 'pw-toggle': {
          const inp = $('#lg-p'); if (!inp) break;
          const show = inp.type === 'password';
          inp.type = show ? 'text' : 'password';
          b.setAttribute('aria-pressed', String(show));
          b.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
          b.title = show ? 'Ocultar contraseña' : 'Mostrar contraseña';
          b.innerHTML = icon(show ? 'ojoNo' : 'ojo');
          inp.focus(); const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (e) { }
          break;
        }
        case 'sheet': S.sheet = id; S.tf = { side: 'C', q: 1, err: '' }; renderSheet(); mountCharts(); setTimeout(() => { const x = $('#sheet .x'); if (x) x.focus(); }, 0); break;
        case 'sheet-close': S.sheet = null; renderSheet(); break;
        case 'tf-side': S.tf.side = id; S.tf.err = ''; renderSheet(); mountCharts(); break;
        case 'tf-max': {
          const k = S.sheet, aId = myAccId(); if (!aId) break;
          const a = S.accounts[aId], c = S.market.corps[k], fee = (Number(S.market.cfg.fee) || 0) / 100;
          S.tf.q = S.tf.side === 'C' ? Math.max(0, Math.floor(a.ed / (c.price * (1 + fee)))) : ((a.pos || {})[k] ? a.pos[k].q : 0);
          const inp = $('#tf-q'); if (inp) inp.value = S.tf.q; const s = $('#tf-sum'); if (s) s.textContent = tradeSummary(k);
          break;
        }
        case 'tf-go': {
          const aId = myAccId(); if (!aId) break;
          S.tf.q = ($('#tf-q') || {}).value || S.tf.q;
          await busy(S.tf.side === 'C' ? 'Comprando…' : 'Vendiendo…', async () => {
            try { const msg = await doTrade(aId, id, S.tf.side, Math.floor(parseNum(S.tf.q))); S.tf.err = ''; toast(msg); }
            catch (e) { S.tf.err = e && e.code ? errMsg(e) : (e && e.message) || 'No se pudo operar.'; }
          }, true);
          renderSheet(); mountCharts(); break;
        }
        case 'unfollow': S.follow = null; try { localStorage.removeItem('ncx-follow'); } catch (e) { } render(); break;
        case 'wk-prev': selectWeek(Math.max(1, (S.weekN || 1) - 1)); render(); break;
        case 'wk-next': selectWeek(Math.min(S.market.week, (S.weekN || 0) + 1)); render(); break;
        case 'wk-open': selectWeek(Number(id)); location.hash = '#noticiero'; break;
        case 'hist-all': S.histAll = !S.histAll; render(); break;
        case 'gran': S.gran = id === 'mes' ? 'mes' : 'sem'; try { localStorage.setItem('ncx-gran', S.gran); } catch (e) { } render(); break;
        case 'ix-go': { const t = document.getElementById('bn-' + id); if (t) { ev.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } break; }
        case 'as-player': S.asPlayer = !S.asPlayer; render(); break;
        case 'atab': S.adminTab = id; render(); break;
        case 'gen': await busy('Tirando 1d60…', generate, true); break;
        case 'draft-regen': if (await ask({ title: 'Reescribir el noticiero', text: 'Se rearman los textos con los números actuales del borrador. Se pierden los cambios de texto que hiciste a mano.', ok: 'Reescribir' })) { NC.recalc(S.market, S.draft); const nw = NC.News.compose(S.market, S.draft); S.draft.hooks = nw.hooks; delete nw.hooks; S.draft.news = nw; S.draft.numsEdited = false; draftChanged(); render(); } break;
        case 'draft-newtext': if (await ask({ title: 'Otra versión de los textos', text: 'Se sortean titulares nuevos con los mismos números. Se pierden los cambios de texto que hiciste a mano.', ok: 'Sortear de nuevo' })) { S.draft.newsSeed = Math.floor(Math.random() * 4294967296); NC.recalc(S.market, S.draft); const nw = NC.News.compose(S.market, S.draft); S.draft.hooks = nw.hooks; delete nw.hooks; S.draft.news = nw; S.draft.numsEdited = false; draftChanged(); render(); } break;
        case 'draft-reroll': if (await ask({ title: 'Volver a tirar', text: 'Se descarta este borrador y se tira de nuevo el 1d60 de las cuatro bolsas.', ok: 'Tirar de nuevo' })) await saveNewDraft(buildDraft(S.market, tableOptsFor(S.market))); break;
        case 'draft-discard': if (await ask({ title: 'Descartar el borrador', text: 'Se borra la tirada de esta semana sin publicarla.', ok: 'Descartar', danger: true })) { clearTimeout(draftT); S.draft = null; S.draftDirty = false; await busy('Descartando el borrador…', () => ddel('gm/draft'), true); render(); } break;
        case 'publish': await publish(); break;
        case 'undo': await undoLast(); break;
        case 'reset': await resetMarket(); break;
        case 'acc-edit': S.editAcc = id; render(); setTimeout(() => { const e = $('#acc-ed'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 0); break;
        case 'acc-close': S.editAcc = null; render(); break;
        case 'corp-new': S.corpForm = { ex: 'AME', sector: 'otro', risk: 'normal', p0: 50, barrio: NC.BARRIOS[0], riv: [], prod: [], act: [], rivx: [] }; S.sheet = null; render(); setTimeout(() => { const e = $('#corp-form'); if (e) e.scrollIntoView({ behavior: 'smooth' }); }, 0); break;
        case 'corp-edit': S.corpForm = clone(S.market.corps[id]); S.sheet = null; S.tab = 'mano-negra'; S.adminTab = 'corpos'; if (location.hash !== '#mano-negra') location.hash = '#mano-negra'; render(); setTimeout(() => { const e = $('#corp-form'); if (e) e.scrollIntoView({ behavior: 'smooth' }); }, 0); break;
        case 'corp-cancel': S.corpForm = null; render(); break;
        case 'corp-noimg': keepCorpForm(); delete S.corpForm.img; delete S.corpForm.imgData; render(); break;
        case 'corp-off': { const m = clone(S.market); m.corps[id].off = !m.corps[id].off; await busy(m.corps[id].off ? 'Suspendiendo la cotización…' : 'Reanudando la cotización…', () => dset('market/state', m), true); S.market = normalizeMarket(m); render(); break; }
        case 'corp-del': {
          const c = S.market.corps[id];
          if (await ask({ title: 'Borrar ' + c.short, text: 'Nadie tiene títulos de esta corpo. Se saca de la bolsa (sus noticias viejas quedan en el historial).', ok: 'Borrar', danger: true })) {
            const m = clone(S.market); delete m.corps[id]; m.order = m.order.filter(k => k !== id);
            for (const k in m.corps) m.corps[k].riv = (m.corps[k].riv || []).filter(x => x !== id);
            await busy('Borrando ' + c.short + '…', () => dset('market/state', m), true); S.market = normalizeMarket(m); render();
          }
          break;
        }
        case 'logout': logout(); break;
        case 'reload': location.reload(); break;
        case 'backup': await exportBackup(); break;
        case 'acc-open': {
          const u = S.users.find(x => x.id === id); if (!u || S.accounts[u.id]) break;
          const ed = Number(S.market.cfg.startEd) || 0;
          await busy('Abriendo la cuenta de ' + u.name + '…', () => dset('accounts/' + u.id, newAccount(u.id, u.name, ed, 'Cuenta abierta por la Mano Negra')), true);
          toast('Cuenta abierta para ' + u.name + '.');
          break;
        }
      }
    } catch (e) { toast(e && e.code ? errMsg(e) : (e && e.message) || 'Algo salió mal.'); }
  });
  document.addEventListener('input', ev => {
    const el = ev.target;
    if (el.matches('[data-dx],[data-dc],[data-dn]')) { if (el.tagName !== 'SELECT') onDraftInput(el); }
    else if (el.id === 'tf-q') { S.tf.q = el.value; S.tf.err = ''; const s = $('#tf-sum'); if (s) s.textContent = tradeSummary(S.sheet); const e = $('#tf-err'); if (e) e.textContent = ''; }
  });
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.matches('select[data-dx]')) onDraftInput(el);
    else if (el.id === 'wk-sel') { selectWeek(Number(el.value)); el.blur(); render(); }
    else if (el.id === 'hc-sel') { S.histCorp = el.value; el.blur(); render(); }
    else if (el.id === 'pl-kind') { S.plKind = el.value; render(); const k = $('#pl-kind'); if (k) k.focus(); }
    else if (el.id === 'follow-sel' && el.value) { S.follow = el.value; try { localStorage.setItem('ncx-follow', el.value); } catch (e) { } el.blur(); render(); }
    else if (el.id === 'cf-img') { keepCorpForm(); handleImage(el.files && el.files[0]); }
    else if (el.id === 'rs-file') { const f = el.files && el.files[0]; el.value = ''; restoreBackup(f); }
  });
  document.addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = ev.target;
    try {
      if (f.id === 'f-play') {
        const aId = myAccId(); if (!aId) return;
        const num = (sel, lo, hi) => { const v = Math.round(parseNum($(sel).value)); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };
        const dirEl = document.querySelector('input[name=pl-dir]:checked');
        const p = fullPlay({ w: S.market.week + 1, kind: $('#pl-kind').value, skill: $('#pl-skill').value, target: $('#pl-tg').value, dir: dirEl ? dirEl.value : null,
          stat: num('#pl-stat', 1, 10), lvl: num('#pl-lvl', 0, 10), d10: num('#pl-d10', 1, 10), luck: num('#pl-luck', 0, 10), st: 'pend', t: Date.now() });
        await busy('Mandando la jugada…', () => dupd('accounts/' + aId, { play: p }), true);
        toast('Jugada enviada. Ahora la tiene que aprobar la Mano Negra.');
        render(); return;
      }
      if (f.id === 'f-loan') {
        const aId = myAccId(); if (!aId) return;
        const way = ev.submitter && ev.submitter.dataset.way === 'repay' ? 'repay' : 'borrow';
        const amt = parseNum($('#ln-amt').value);
        try {
          const na = way === 'repay' ? NC.repay(S.accounts[aId], S.market, amt) : NC.borrow(S.accounts[aId], S.market, amt);
          await busy(way === 'repay' ? 'Devolviendo…' : 'Pidiendo el préstamo…', () => dupd('accounts/' + aId, { ed: na.ed, loan: na.loan, log: na.log }), true);
          toast(way === 'repay' ? 'Devolviste ' + NC.money(amt) + '.' : 'El fixer te prestó ' + NC.money(amt) + '. No te olvides de devolverlo.');
        } catch (e) { toast(e.message || errMsg(e)); }
        return;
      }
      if (f.id === 'f-order') {
        const aId = myAccId(); if (!aId) return;
        try {
          const na = NC.addOrder(S.accounts[aId], S.market, { id: f.dataset.id, type: $('#or-t').value, px: parseNum($('#or-px').value), q: parseNum($('#or-q').value) });
          await busy('Guardando la orden…', () => dupd('accounts/' + aId, { orders: na.orders }), true);
          toast('Orden guardada. La ves en «Mi cuenta».');
        } catch (e) { toast(e.message || errMsg(e)); }
        return;
      }
      if (f.id === 'f-evt') {
        const imp = Number($('#ev-imp').value);
        const ev = { target: $('#ev-tg').value, imp, title: ($('#ev-t').value || '').trim().slice(0, 120), text: ($('#ev-x').value || '').trim().slice(0, 600) };
        const evs = (S.table.events || []).concat([ev]);
        await busy('Guardando el evento…', () => dset('gm/table', { events: evs }), true);
        S.table = { events: evs }; toast('Evento cargado para la semana ' + (S.market.week + 1) + '.'); render(); return;
      }
      if (f.id === 'f-login') {
        if (S.busy) return;
        const u = $('#lg-u') ? $('#lg-u').value : '', p = $('#lg-p') ? $('#lg-p').value : '';
        const btn = $('#f-login button[type=submit]'); if (btn) btn.disabled = true;
        try { await busy('Entrando…', () => login(u, p), true); } finally {
          if (S.mode === 'login') { render(); const i = $('#lg-u'); if (i) i.value = u; const pw = $('#lg-p'); if (pw) pw.focus(); }
        }
      } else if (f.id === 'f-acc') {
        const alias = ($('#acc-alias').value || '').trim().slice(0, 32);
        if (!alias) return;
        S.accErr = '';
        const ed = Number(S.market.cfg.startEd) || 0;
        await busy('Abriendo tu cuenta…', async () => {
          try {
            await dset('accounts/' + S.me.id, newAccount(S.me.id, alias, ed, 'Apertura de cuenta'));
            toast('Cuenta abierta. ¡Suerte en la bolsa, ' + alias + '!');
          } catch (e) { S.accErr = errMsg(e); }
        }, true);
        render();
      } else if (f.id === 'f-bank') {
        const id = S.me.id, a = S.accounts[id], m = S.market;
        const k = (document.querySelector('input[name=bk-k]:checked') || {}).value === 'W' ? 'W' : 'E';
        const amt = NC.round2(parseNum($('#bk-ed').value)), note = ($('#bk-note').value || '').trim().slice(0, 80);
        S.bankErr = '';
        if (!a || m.cfg.bank === false) S.bankErr = 'El banco está cerrado.';
        else if (!(amt > 0)) S.bankErr = 'Poné un monto mayor que cero.';
        else if (!note) S.bankErr = 'Escribí el concepto: de dónde sale o en qué se va la plata.';
        else if (k === 'W' && amt > (a.ed || 0) + 0.004) S.bankErr = 'No te alcanza: tenés ' + NC.money(a.ed || 0) + ' líquidos.';
        if (S.bankErr) { render(); return; }
        const ed = NC.round2((a.ed || 0) + (k === 'E' ? amt : -amt));
        const log = [{ t: Date.now(), w: m.week, k, ed: k === 'E' ? amt : -amt, note }].concat(a.log || []).slice(0, 80);
        await busy(k === 'E' ? 'Registrando el ingreso…' : 'Registrando el egreso…', async () => {
          try { await dupd('accounts/' + id, { ed, log }); toast((k === 'E' ? 'Ingreso' : 'Egreso') + ' registrado: ' + NC.money(amt) + '.'); const x = $('#bk-ed'); if (x) x.value = ''; const y = $('#bk-note'); if (y) y.value = ''; }
          catch (e) { S.bankErr = errMsg(e); render(); }
        }, true);
      } else if (f.id === 'f-alias') {
        const alias = ($('#al-in').value || '').trim().slice(0, 32);
        await busy('Guardando el alias…', () => dupd('accounts/' + S.me.id, { alias }), true); toast('Alias guardado.'); const ai = $('#al-in'); if (ai) ai.blur();
      } else if (f.id === 'f-init') {
        const raw = Math.round(parseNum($('#in-pre').value));
        if (!(raw >= NC.MIN_PRE)) { const e = $('#in-err'); if (e) e.textContent = 'La bolsa abre con al menos ' + NC.MIN_PRE + ' semanas de historia.'; return; }
        const pre = Math.min(104, raw);
        const dt = /^\d{4}-\d{2}-\d{2}$/.test($('#in-date').value) ? $('#in-date').value : '2045-01-23';
        await initMarket(pre, dt, Math.max(0, Math.round(parseNum($('#in-ed').value) || 0)));
      } else if (f.id === 'f-ff') {
        if (S.busy) return;
        await fastForward(parseNum($('#ff-n').value));
      } else if (f.id === 'f-cfg') await saveCfg();
      else if (f.id === 'f-corp') { keepCorpForm(); await saveCorp(); }
      else if (f.id === 'f-accedit') await saveAccEdit();
      else if (f.id === 'f-acctrade') {
        const k = $('#at-k').value, side = $('#at-s').value, q = Math.floor(parseNum($('#at-q').value));
        const msg = await busy('Operando…', () => doTrade(S.editAcc, k, side, q), true);
        toast(msg + ' (por ' + accName(S.editAcc, S.accounts[S.editAcc]) + ')');
      } else if (f.id === 'f-newacc') {
        const alias = ($('#na-alias').value || '').trim().slice(0, 32); if (!alias) return;
        const ed = Math.max(0, NC.round2(parseNum($('#na-ed').value) || 0));
        const id = 'm-' + Math.random().toString(36).slice(2, 10);
        await busy('Creando la cuenta…', () => dset('accounts/' + id, newAccount(null, alias, ed, 'Cuenta manual creada por la Mano Negra')), true);
        toast('Cuenta manual creada: ' + alias + '.');
      }
    } catch (e) { toast(e && e.code ? errMsg(e) : (e && e.message) || 'Algo salió mal.'); }
  });
  document.addEventListener('error', ev => { const t = ev.target; if (t && t.tagName === 'IMG' && t.closest('.emb')) t.remove(); }, true);
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { if (!$('#modal').hidden) { const n = $('#mq-no'); if (n) n.click(); } else if (S.sheet) { S.sheet = null; renderSheet(); } } });
  /* La palabra de confirmación se compara sin mayúsculas ni tildes: los teclados de celular escriben «Reiniciar». */
  const normWord = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
  function ask(o) {
    return new Promise(res => {
      const m = $('#modal');
      m.innerHTML = '<div class="card" role="dialog" aria-modal="true" aria-labelledby="mq-t"><h2 class="h2" id="mq-t">' + esc(o.title) + '</h2><p>' + esc(o.text) + '</p>' +
        (o.typed ? '<label class="f" for="mq-in">Escribí ' + esc(o.typed) + ' para confirmar</label><input type="text" id="mq-in" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done"><p class="err" id="mq-err" role="alert"></p>' : '') +
        (o.checkbox ? '<label class="chk"><input type="checkbox" id="mq-cb"> ' + esc(o.checkbox) + '</label>' : '') +
        '<div class="btns"><button class="btn ' + (o.danger ? 'danger' : 'red') + '" id="mq-ok">' + esc(o.ok || 'Confirmar') + '</button><button class="btn ghost" id="mq-no">Cancelar</button></div></div>';
      m.hidden = false;
      const close = v => { m.hidden = true; m.innerHTML = ''; res(v); };
      const ok = () => {
        if (o.typed && normWord($('#mq-in').value) !== normWord(o.typed)) {
          $('#mq-err').textContent = 'Tiene que decir ' + o.typed + '. Da igual si va en mayúsculas o minúsculas.';
          $('#mq-in').focus(); return;
        }
        close(o.checkbox ? { ok: true, cb: $('#mq-cb').checked } : true);
      };
      $('#mq-ok').onclick = ok;
      $('#mq-no').onclick = () => close(false);
      if (o.typed) {
        const inp = $('#mq-in');
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
        inp.addEventListener('input', () => { $('#mq-err').textContent = ''; });
      }
      m.onclick = e => { if (e.target === m) close(false); };
      setTimeout(() => ($('#mq-in') || $('#mq-ok')).focus(), 0);
    });
  }

  /* ================= conexión ================= */
  let unW = null, unG = null;
  function selectWeek(n) {
    if (!S.db || !n || n < 1) { S.weekN = null; S.weekDoc = null; return; }
    if (S.weekN === n && unW) return;
    S.weekN = n; S.weekDoc = null; S.weekLoaded = false; S.gmWeek = null;
    if (unW) unW(); if (unG) { unG(); unG = null; }
    unW = S.db.doc('weeks/' + wid(n)).onSnapshot(s => { if (S.weekN !== n) return; S.weekDoc = s.exists ? s.data() : null; S.weekLoaded = true; scheduleRender(); }, () => { S.weekLoaded = true; scheduleRender(); });
    if (S.me.owner) unG = S.db.doc('gm/' + wid(n)).onSnapshot(s => { if (S.weekN !== n) return; S.gmWeek = s.exists ? s.data() : null; scheduleRender(); }, () => { });
  }
  function resolveNames() {
    const names = {};
    for (const u of S.users) names[u.id] = u.name;
    S.names = names;
  }
  function subscribe() {
    const db = S.db;
    const t = setTimeout(() => { if (!S.mLoaded) { S.timeout = true; scheduleRender(); } }, 10000);
    db.doc('market/state').onSnapshot(snap => {
      clearTimeout(t); S.timeout = false;
      const prevLatest = S.market ? S.market.week : null;
      S.market = snap.exists ? normalizeMarket(snap.data()) : null; S.mLoaded = true;
      if (prevLatest != null && S.market && S.market.week > prevLatest) onNewWeek(S.market.week);
      if (S.market && S.market.week && (S.weekN == null || S.weekN === prevLatest || S.weekN > S.market.week)) selectWeek(S.market.week);
      scheduleRender();
    }, e => { clearTimeout(t); S.err = errMsg(e); S.mLoaded = true; scheduleRender(); });
    db.collection('accounts').onSnapshot(snap => {
      const a = {}; for (const d of snap.docs) a[d.id] = d.data();
      if (S.me.owner && S.aLoaded && S.market && !S.busy) {
        const w = S.market.week + 1;
        for (const id in a) {   // movimientos de banco de los jugadores
          if (id === S.me.id || !S.accounts[id]) continue;
          const old = ((S.accounts[id].log || [])[0] || {}).t || 0;
          for (const l of (a[id].log || []).slice(0, 5)) if (l.t > old && (l.k === 'E' || l.k === 'W')) { const msg = accName(id, a[id]) + (l.k === 'E' ? ' ingresó ' : ' gastó ') + NC.money(Math.abs(l.ed)) + ': ' + (l.note || 'sin concepto') + '.'; toast(msg); notify('Bolsa de Night City', msg); }
        }
        for (const id in a) { const p = a[id].play, q = S.accounts[id] && S.accounts[id].play; if (id !== S.me.id && p && p.w === w && p.st === 'pend' && !(q && q.w === w && q.t === p.t)) { const nm = accName(id, a[id]); toast(nm + ' mandó una jugada.'); notify('Bolsa de Night City', nm + ' mandó una jugada para la semana ' + w + '.'); } }
      }
      S.accounts = a; S.aLoaded = true; resolveNames(); scheduleRender();
    }, () => { S.aLoaded = true; scheduleRender(); });
    if (S.me.owner) db.doc('gm/table').onSnapshot(snap => {
      const t = snap.exists ? snap.data() : {};
      S.table = { events: Array.isArray(t.events) ? t.events : [] };
      scheduleRender();
    }, () => { });
    if (S.me.owner) db.doc('gm/draft').onSnapshot(snap => {
      if (!S.draftDirty && !S.busy) S.draft = snap.exists ? clone(snap.data()) : null;
      scheduleRender();
    }, () => { });
  }
  const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);
  async function startSession(u) {
    S.me = { id: u.id, owner: u.role === 'mano', name: u.name };
    resolveNames();
    S.mode = 'loading'; render();
    let be;
    try { be = await withTimeout(window.NCBackend || Promise.reject(new Error('Falta backend.js.')), 25000, 'Firebase tardó demasiado en cargar.'); }
    catch (e) { S.mode = 'fatal'; S.err = 'No se pudo cargar Firebase (' + ((e && e.message) || 'error') + '). Revisá la conexión o si algún bloqueador frena gstatic.com.'; render(); return; }
    if (be.kind === 'demo') { S.mode = 'demo'; S.db = MemoryDB('ncx-demo-v1', Math.min(5000, Math.max(0, Number(new URLSearchParams(location.search).get('lag')) || 0))); }
    else {
      try { await withTimeout(be.ready, 25000, 'La sesión de Firebase no respondió.'); }
      catch (e) { S.mode = 'fatal'; S.err = 'No se pudo abrir la sesión de Firebase: ' + ((e && e.code) || (e && e.message) || 'error') + '. Revisá que el acceso anónimo siga habilitado en Authentication.'; render(); return; }
      S.mode = 'shared'; S.db = be.db;
    }
    subscribe(); render();
  }
  async function connect() {
    try { S.users = await loadUsers(); }
    catch (e) { S.mode = 'fatal'; S.err = 'No se pudo leer la lista de usuarios (' + ((e && e.message) || 'error') + ').'; render(); return; }
    if (!S.users.length) { S.mode = 'fatal'; S.err = 'usuarios.txt no tiene ningún usuario válido. Cada línea va como usuario:contraseña:rol.'; render(); return; }
    const u = await restoreSession();
    if (u) await startSession(u);
    else { S.mode = 'login'; render(); setTimeout(() => { const i = $('#lg-u'); if (i) i.focus(); }, 0); }
  }
  function route() {
    const h = (location.hash || '').slice(1);
    S.tab = h === 'tele' || TABS.some(t => t[0] === h) ? h : 'mercado';
    S.sheet = null;
    if (S.tab !== 'noticiero') stopTTS(); else setUnseen(0);
    render(); window.scrollTo(0, 0); teleTick();
  }
  window.addEventListener('hashchange', route);
  S.tab = location.hash === '#tele' || TABS.some(t => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'mercado';
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.tab === 'noticiero') setUnseen(0); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });

  /* ================= puente con AFICS (afics.js) ================= */
  /* Lleva a una pestaña (y a una sección de la Mano Negra) y marca el panel pedido. */
  function goTo(tab, anchor, sub) {
    return new Promise(res => {
      if (sub) S.adminTab = sub;
      S.sheet = null;
      const after = () => setTimeout(() => {
        const e = anchor && document.getElementById(anchor);
        if (e) {
          e.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
          e.classList.add('af-hl'); setTimeout(() => e.classList.remove('af-hl'), 2400);
        }
        res();
      }, 60);
      if (location.hash !== '#' + tab) { window.addEventListener('hashchange', after, { once: true }); location.hash = '#' + tab; }
      else { render(); after(); }
    });
  }
  const setVal = (id, v) => { const e = document.getElementById(id); if (e && v != null && v !== '') e.value = String(v); };
  /* Completa el formulario de la jugada con lo que calculó AFICS. El 1d10 lo carga el jugador. */
  async function aficsFillPlay(p) {
    S.plKind = NC.PLAYS[p.kind] ? p.kind : 'mover';
    await goTo('cuenta', 'p-play');
    if (!$('#f-play')) { toast('No hay formulario de jugada disponible ahora.'); return; }
    setVal('pl-skill', p.skill); setVal('pl-tg', p.target);
    if (p.dir) { const r = document.querySelector('input[name=pl-dir][value="' + p.dir + '"]'); if (r) r.checked = true; }
    setVal('pl-stat', p.stat); setVal('pl-lvl', p.lvl); setVal('pl-luck', p.luck);
    const d = $('#pl-d10'); if (d) d.focus({ preventScroll: true });
    toast('AFICS completó la jugada. Falta tu 1d10: tiralo en la mesa y cargalo.');
  }
  /* Completa el formulario de eventos de la mesa. No lo agrega: lo revisa la Mano Negra. */
  async function aficsFillEvent(e) {
    await goTo('mano-negra', 'f-evt', 'semana');
    if (!$('#f-evt')) { toast('No encontré el formulario de eventos.'); return; }
    setVal('ev-tg', e.target); setVal('ev-imp', e.imp); setVal('ev-t', e.title); setVal('ev-x', e.text);
    const t = $('#ev-t'); if (t) t.focus({ preventScroll: true });
    toast('AFICS completó el evento. Revisalo y tocá «Agregar evento».');
  }
  function aficsRules() {
    const t = document.createElement('textarea');
    t.innerHTML = rulesPanel().replace(/<\/(p|h2|h3)>/g, '\n').replace(/<[^>]+>/g, '');
    return t.value.replace(/\n{2,}/g, '\n').trim();
  }
  window.NCX = { S, NC, render, toast, notify, isAdmin, myAccId, accName, vhOf, weekChange, lastSum, playsFor, marketText, rollText, dset, go: goTo, fillPlay: aficsFillPlay, fillEvent: aficsFillEvent, rulesText: aficsRules };
  if (window.AFICS) AFICS.init(window.NCX);

  render();
  connect();
  teleTick();
}
