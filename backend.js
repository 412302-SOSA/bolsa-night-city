/* Bolsa de Night City · conexión con Firebase
   Abre una sesión anónima de Firebase (las reglas de Firestore la exigen) y expone la base
   con la misma interfaz que usa app.js: db.doc(ruta) y db.collection(ruta), con get, set,
   update, delete y onSnapshot. El login de los jugadores es aparte: usuarios.txt. */
(function (root) {
  'use strict';

  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyB32okmGYGdoH7vPJTgqJ2fn_XPkGdvjaQ',
    authDomain: 'bolsa-night-city.firebaseapp.com',
    projectId: 'bolsa-night-city',
    storageBucket: 'bolsa-night-city.firebasestorage.app',
    messagingSenderId: '284951100198',
    appId: '1:284951100198:web:d35923b6bb8002f56cdfe7'
  };
  const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
  /* Verificación de aplicaciones (App Check) con reCAPTCHA v3. Vacío = apagada.
     Firebase la vuelve obligatoria para AI Logic el 21 de enero de 2027: antes de esa fecha, registrá la app
     en App Check con reCAPTCHA v3 (la clave secreta va en la consola) y pegá acá la clave de sitio (es pública). */
  const RECAPTCHA_SITE_KEY = '';

  /* Firestore no acepta arrays dentro de arrays (por ejemplo vh: [[semana, valor], ...]).
     Se guardan envueltos en un mapa y se desenvuelven al leer. */
  const NA = 'nestedArr';
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  function enc(v) {
    if (Array.isArray(v)) return v.map(x => Array.isArray(x) ? { [NA]: enc(x) } : enc(x));
    if (isObj(v)) { const o = {}; for (const k of Object.keys(v)) if (v[k] !== undefined) o[k] = enc(v[k]); return o; }
    return v;
  }
  function dec(v) {
    if (Array.isArray(v)) return v.map(x => (isObj(x) && Object.keys(x).length === 1 && Array.isArray(x[NA])) ? dec(x[NA]) : dec(x));
    if (isObj(v)) { const o = {}; for (const k of Object.keys(v)) o[k] = dec(v[k]); return o; }
    return v;
  }

  /* Traduce los códigos de error de Firestore a los que entiende app.js. */
  function wrap(e) {
    const c = e && e.code ? String(e.code).replace(/^firestore\//, '') : '';
    const msg = (e && e.message) || '';
    const map = {
      'permission-denied': 'denied', unauthenticated: 'denied',
      'resource-exhausted': /quota/i.test(msg) ? 'quota_exceeded' : 'resource_exhausted',
      'not-found': 'not_found', 'invalid-argument': 'invalid_argument', 'failed-precondition': 'invalid_argument',
      unavailable: 'unavailable', 'deadline-exceeded': 'unavailable'
    };
    const err = new Error(msg || 'Error de Firebase');
    err.code = map[c] || c || 'unknown';
    err.raw = e;
    return err;
  }

  /* F: funciones del SDK modular de Firestore; fs: la instancia. Separado para poder probarlo. */
  function makeAdapter(F, fs) {
    const guard = p => p.catch(e => { throw wrap(e); });
    const snapDoc = s => { const ex = s.exists(); return { id: s.id, exists: ex, data: () => ex ? dec(s.data()) : undefined, metadata: s.metadata || {} }; };
    const snapQuery = q => { const docs = q.docs.map(snapDoc); return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: q.metadata || {} }; };
    /* update() mezcla mapas anidados en profundidad, igual que la base anterior: cada hoja va con su FieldPath. */
    function flat(o, pre, out) {
      for (const k of Object.keys(o)) {
        const v = o[k];
        if (v === undefined) continue;
        const p = pre.concat([k]);
        if (isObj(v) && Object.keys(v).length) flat(v, p, out);
        else out.push(new F.FieldPath(...p), enc(v));
      }
      return out;
    }
    function docRef(path) {
      const r = F.doc(fs, path);
      return {
        id: r.id, path,
        get: () => guard(F.getDoc(r).then(snapDoc)),
        set: v => guard(F.setDoc(r, enc(v))),
        update: v => { const a = flat(v || {}, [], []); return a.length ? guard(F.updateDoc(r, ...a)) : Promise.resolve(); },
        delete: () => guard(F.deleteDoc(r)),
        onSnapshot: (next, err) => F.onSnapshot(r, s => next(snapDoc(s)), e => { if (err) err(wrap(e)); }),
        collection: c => collRef(path + '/' + c)
      };
    }
    function collRef(path) {
      const c = F.collection(fs, path);
      return {
        path,
        doc: id => docRef(path + '/' + (id || F.doc(c).id)),
        get: () => guard(F.getDocs(c).then(snapQuery)),
        onSnapshot: (next, err) => F.onSnapshot(c, q => next(snapQuery(q)), e => { if (err) err(wrap(e)); })
      };
    }
    /* Escrituras en lote (abrir, adelantar o restaurar la bolsa): hasta 400 operaciones por lote. */
    async function batchWrite(ops, onProg) {
      for (let i = 0; i < ops.length; i += 400) {
        const b = F.writeBatch(fs);
        for (const o of ops.slice(i, i + 400)) {
          const r = F.doc(fs, o.path);
          if (o.op === 'delete') b.delete(r);
          else if (o.op === 'update') { const a = flat(o.data || {}, [], []); if (a.length) b.update(r, ...a); }
          else b.set(r, enc(o.data));
        }
        await guard(b.commit());
        if (onProg) onProg(Math.min(i + 400, ops.length), ops.length);
      }
    }
    return { doc: docRef, collection: collRef, batchWrite };
  }

  const api = { makeAdapter, enc, dec, wrap, config: FIREBASE_CONFIG };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }

  /* ---------- en el navegador ---------- */
  root.NCFirebase = api;
  root.NCBackend = (async () => {
    if (/[?&]demo\b/.test(root.location.search)) return { kind: 'demo' };
    const [A, Au, Fi] = await Promise.all([
      import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')
    ]);
    const app = A.initializeApp(FIREBASE_CONFIG);
    if (RECAPTCHA_SITE_KEY) {
      try { const AC = await import(SDK + 'firebase-app-check.js'); AC.initializeAppCheck(app, { provider: new AC.ReCaptchaV3Provider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true }); }
      catch (e) { console.warn('[bolsa] No arrancó App Check', e); }
    }
    const auth = Au.getAuth(app);
    const fs = Fi.initializeFirestore(app, { ignoreUndefinedProperties: true });
    let ok, ko;
    const ready = new Promise((a, b) => { ok = a; ko = b; });
    Au.onAuthStateChanged(auth, u => {
      if (u) ok(u);
      else Au.signInAnonymously(auth).catch(e => { ko(e); console.error('[bolsa] No se pudo abrir la sesión anónima de Firebase', e); });
    }, e => ko(e));
    return { kind: 'firebase', db: makeAdapter(Fi, fs), ready, app, projectId: FIREBASE_CONFIG.projectId };
  })();
  root.NCBackend.catch(e => console.error('[bolsa] No cargó Firebase', e));

  /* Gemini por Firebase AI Logic (nivel gratis de la API de Gemini Developer). Se carga recién cuando AFICS lo usa. */
  let aiMod = null, aiInst = null;
  root.NCAI = {
    load: () => aiMod || (aiMod = import(SDK + 'firebase-ai.js').catch(e => { aiMod = null; throw e; })),
    async model(opts) {
      const be = await root.NCBackend;
      let app = be && be.app;
      if (!app && /[?&]ia\b/.test(root.location.search)) {   // ?demo&ia: datos locales, pero Gemini de verdad
        const A = await import(SDK + 'firebase-app.js');
        app = A.getApps().find(x => x.name === 'afics') || A.initializeApp(FIREBASE_CONFIG, 'afics');
      }
      if (!app) throw Object.assign(new Error('Sin Firebase (modo demo).'), { code: 'demo' });
      const AI = await root.NCAI.load();
      if (!aiInst) aiInst = AI.getAI(app, { backend: new AI.GoogleAIBackend() });
      return AI.getGenerativeModel(aiInst, opts);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
