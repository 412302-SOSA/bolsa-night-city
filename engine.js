/* Bolsa de Night City · motor de mercado
   1d60 por bolsa + ciclo de Wyckoff (acumulación → alza → distribución → baja).
   Corre en el navegador (globalThis.NC) y en Node (require('./engine.js')). */
(function (G) {
  'use strict';
  const NC = G.NC = G.NC || {};

  /* ---------------- azar ---------------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function makeRng(seed) {
    if (seed == null) {
      try { const b = new Uint32Array(1); G.crypto.getRandomValues(b); seed = b[0]; }
      catch (e) { seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0; }
    }
    const r = mulberry32(seed >>> 0);
    r.seed = seed >>> 0;
    return r;
  }
  const d60 = rng => 1 + Math.floor(rng() * 60);
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const round2 = x => Math.round(x * 100) / 100;
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ---------------- bandas del 1d60 ---------------- */
  const BANDS = {
    crash: { id: 'crash', lo: 1, hi: 10, nombre: 'Bear market duro', corto: 'Bear duro', lectura: 'en picada' },
    bear: { id: 'bear', lo: 11, hi: 20, nombre: 'Bear market', corto: 'Bear', lectura: 'bajista' },
    lat: { id: 'lat', lo: 21, hi: 40, nombre: 'Lateral', corto: 'Lateral', lectura: 'de costado, sin rumbo claro' },
    bull: { id: 'bull', lo: 41, hi: 50, nombre: 'Bull market', corto: 'Bull', lectura: 'alcista' },
    euf: { id: 'euf', lo: 51, hi: 60, nombre: 'Bull market duro', corto: 'Bull duro', lectura: 'en euforia' }
  };
  const band = e => e <= 10 ? 'crash' : e <= 20 ? 'bear' : e <= 40 ? 'lat' : e <= 50 ? 'bull' : 'euf';
  function intensity(e) {
    if (e <= 2) return 'catastrófico';
    if (e <= 5) return 'severo';
    if (e <= 8) return 'violento';
    if (e <= 10) return 'contenido';
    if (e <= 14) return 'fuerte';
    if (e <= 17) return 'moderado';
    if (e <= 20) return 'leve';
    if (e <= 27) return 'con sesgo bajista';
    if (e <= 33) return 'plano';
    if (e <= 40) return 'con sesgo alcista';
    if (e <= 44) return 'leve';
    if (e <= 47) return 'firme';
    if (e <= 50) return 'fuerte';
    if (e <= 55) return 'fuerte';
    if (e <= 58) return 'eufórico';
    return 'maníaco';
  }
  /* Variación base del índice según la tirada efectiva (fracción, antes de volatilidad).
     1 = catástrofe (-16 %), 10 = -5 %, 20 = -1,4 %, 21..40 = ±1 %, 41 = +1,3 %, 50 = +3,7 %, 60 = +11 %.
     Caídas más violentas que subidas: el mercado sube por la escalera y baja por el ascensor. */
  const TUNE = {
    crash: [0.03, 0.09], bear: [0.010, 0.018], lat: 0.007, bull: [0.010, 0.016], euf: [0.028, 0.052],
    noise: 0.002, volLo: 0.85, volHi: 1.35, volK: 7,
    alza: 4, baja: -4, alzaTired: 9, bajaTired: 6
  };
  function baseReturn(e) {
    const T = TUNE;
    if (e <= 10) { const t = (10 - e) / 9; return -(T.crash[0] + T.crash[1] * t * t); }
    if (e <= 20) { const t = (20 - e) / 9; return -(T.bear[0] + T.bear[1] * t); }
    if (e <= 40) return -T.lat + 2 * T.lat * (e - 21) / 19;
    if (e <= 50) { const t = (e - 41) / 9; return T.bull[0] + T.bull[1] * t; }
    const t = (e - 51) / 9; return T.euf[0] + T.euf[1] * t * t;
  }
  /* Componente propio de cada corpo: su propia tirada 1d60 llevada a [-1, 1]. */
  function corpShock(n) {
    if (n <= 10) { const t = (10 - n) / 9; return -(0.55 + 0.45 * t * t); }
    if (n <= 20) { const t = (20 - n) / 9; return -(0.15 + 0.30 * t); }
    if (n <= 40) return -0.10 + 0.20 * (n - 21) / 19;
    if (n <= 50) { const t = (n - 41) / 9; return 0.15 + 0.30 * t; }
    const t = (n - 51) / 9; return 0.55 + 0.45 * t * t;
  }

  /* ---------------- ciclo de Wyckoff ---------------- */
  const PHASES = {
    acum: { id: 'acum', nombre: 'Acumulación', pub: 'Rango lateral' },
    alza: { id: 'alza', nombre: 'Tendencia alcista', pub: 'Tendencia alcista' },
    dist: { id: 'dist', nombre: 'Distribución', pub: 'Rango lateral' },
    baja: { id: 'baja', nombre: 'Tendencia bajista', pub: 'Tendencia bajista' }
  };
  const EVENTS = {
    rango: 'Rango lateral',
    spring: 'Spring (sacudida bajista)',
    falla: 'Ruptura del piso',
    sos: 'Signo de fuerza (ruptura alcista)',
    tend_up: 'Continuación alcista',
    pullback: 'Retroceso sano',
    correccion: 'Corrección fuerte',
    quiebre: 'Quiebre de tendencia',
    cisne: 'Cisne negro',
    bc: 'Clímax comprador',
    agot_up: 'Agotamiento comprador',
    utad: 'Upthrust (trampa alcista)',
    sow: 'Signo de debilidad (ruptura bajista)',
    reacum: 'Re-acumulación (ruptura alcista)',
    tend_down: 'Continuación bajista',
    rebote: 'Rebote de alivio',
    gato: 'Rebote del gato muerto',
    sc: 'Clímax vendedor (capitulación)',
    agot: 'Agotamiento vendedor',
    giro: 'Giro en V'
  };
  /* Modificador de fase al d60. w = semanas ya cumplidas en la fase. */
  function phaseMod(s) {
    const w = s.pw || 0;
    switch (s.phase) {
      case 'acum': return Math.min(4, Math.max(0, w - 3));        // el resorte se comprime: presión de ruptura
      case 'dist': return -Math.min(4, Math.max(0, w - 3));
      case 'alza': return w >= TUNE.alzaTired ? Math.max(1, TUNE.alza - (w - TUNE.alzaTired + 1)) : TUNE.alza;   // la tendencia se cansa
      case 'baja': return w >= TUNE.bajaTired ? Math.min(-1, TUNE.baja + (w - TUNE.bajaTired + 1)) : TUNE.baja;
      default: return 0;
    }
  }
  /* Qué pasa con la fase según la tirada natural (n) y la efectiva (e). */
  function stepPhase(s, n, e) {
    const b = band(e), w = s.pw || 0;
    const r = (ev, next, pend, why) => ({ ev, next: next || s.phase, pend: pend || 0, pendWhy: why || '' });
    switch (s.phase) {
      case 'acum':
        if (n === 1) return r('falla', 'baja');
        if (b === 'euf' && w >= 1) return r('sos', 'alza');
        if (b === 'bull' && w >= 3) return r('sos', 'alza');
        if (b === 'crash') return r('spring', 'acum', 6, 'Rebote técnico tras el spring');
        if (w >= 9 && e >= 33) return r('sos', 'alza');
        return r('rango');
      case 'alza':
        if (n === 1) return r('cisne', 'baja');
        if (b === 'euf' && w >= 6 && n >= 48) return r('bc', 'dist', -5, 'Reacción automática tras el clímax comprador');
        if (b === 'crash') return w >= 4 ? r('quiebre', 'dist') : r('correccion', 'alza', 3, 'Compradores de la baja');
        if (b === 'bear') return r('pullback', 'alza', 2, 'Compradores de la baja');
        if (w >= 11 && b === 'lat') return r('agot_up', 'dist');
        return r('tend_up');
      case 'dist':
        if (n === 1) return r('cisne', 'baja');
        if (b === 'crash' && w >= 1) return r('sow', 'baja');
        if (b === 'bear' && w >= 3) return r('sow', 'baja');
        if (b === 'euf') return (n === 60 || (w >= 3 && n >= 57)) ? r('reacum', 'alza') : r('utad', 'dist', -6, 'Resaca de la trampa alcista');
        if (w >= 9 && e <= 28) return r('sow', 'baja');
        return r('rango');
      case 'baja':
        if (n === 60 && w >= 3) return r('giro', 'alza');
        if (b === 'crash' && w >= 2) return r('sc', 'acum', 5, 'Rally automático tras la capitulación');
        if (b === 'euf') return r('gato', 'baja', -4, 'Resaca del rebote del gato muerto');
        if (b === 'bull') return r('rebote');
        if (w >= 8 && b === 'lat') return r('agot', 'acum');
        return r('tend_down');
      default:
        return r('rango');
    }
  }
  const contagion = n => n <= 6 ? -2 : n <= 15 ? -1 : n >= 55 ? 2 : n >= 46 ? 1 : 0;
  function nextVol(vol, R) {
    const target = TUNE.volLo + Math.min(TUNE.volHi - TUNE.volLo, Math.abs(R) * TUNE.volK);
    return Math.round(clamp(0.7 * vol + 0.3 * target, TUNE.volLo, TUNE.volHi) * 1000) / 1000;
  }
  const vixOf = (vol, R) => Math.round(clamp(12 + (vol - 0.85) * 40 + (R < 0 ? -R * 220 : -R * 40), 9, 85));

  /* ---------------- bolsas ---------------- */
  const EXCHANGES = {
    ARA: { id: 'ARA', nombre: 'Bolsa Arasaka', corto: 'Arasaka', idx: 'ARS 500', ciudad: 'Tokio', base: 5000, lider: 'Arasaka', gob: 'el gobierno japonés', fase0: ['acum', 2] },
    MIL: { id: 'MIL', nombre: 'Bolsa Militech', corto: 'Militech', idx: 'MTI 2000', ciudad: 'Washington D. C.', base: 2000, lider: 'Militech', gob: 'la Administración Kress', fase0: ['alza', 2] },
    AME: { id: 'AME', nombre: 'Mercado Americano', corto: 'Americanas', idx: 'NUSA 100', ciudad: 'Night City', base: 1000, lider: 'Petrochem', gob: 'el Congreso de los Nuevos Estados Unidos', fase0: ['alza', 5] },
    EXT: { id: 'EXT', nombre: 'Mercado Extranjero', corto: 'Extranjeras', idx: 'EURASIA 50', ciudad: 'Moscú', base: 400, lider: 'SovOil', gob: 'el Kremlin', fase0: ['dist', 1] }
  };
  const EX_IDS = ['ARA', 'MIL', 'AME', 'EXT'];
  const others = id => EX_IDS.filter(x => x !== id);
  const other = id => others(id)[0];
  /* Promedio de lo que hicieron las otras bolsas: alimenta la beta cruzada de cada corpo. */
  const crossR = (ex, id) => { const o = others(id).filter(x => ex[x]); return o.length ? o.reduce((a, x) => a + ex[x].R, 0) / o.length : 0; };
  const MIN_PRICE = 0.5, MIN_LEVEL = 1, MIN_R = -0.95;
  function initEx(id, phase, pw) {
    const b = EXCHANGES[id].base;
    return { level: b, phase, pw, pend: 0, pendWhy: '', vol: 0.9, vix: 15, rlo: b, rhi: b, peak: b, hist: [b], ph: [phase] };
  }

  /* ---------------- sectores y corpos (Cyberpunk RED, págs. 267-282) ---------------- */
  const SECTORS = {
    seguridad: 'Seguridad y fuerzas privadas',
    armas: 'Armas y mercenarios',
    biotec: 'Biotecnología',
    alimentos: 'Alimentos y bebidas',
    medios: 'Medios y entretenimiento',
    energia: 'Petroquímica y energía',
    ciberware: 'Ciberware y mejoras',
    medicina: 'Medicina y emergencias',
    datos: 'Comunicaciones y datos',
    robotica: 'Robótica y maquinaria',
    investigacion: 'Investigación privada',
    finanzas: 'Finanzas e inversiones',
    transporte: 'Vehículos y transporte',
    otro: 'Otro rubro'
  };
  const RISK = {
    defensiva: { nombre: 'Defensiva', beta: 0.6, idio: 0.04 },
    estable: { nombre: 'Estable', beta: 0.85, idio: 0.06 },
    normal: { nombre: 'Normal', beta: 1.0, idio: 0.07 },
    agresiva: { nombre: 'Agresiva', beta: 1.3, idio: 0.09 },
    especulativa: { nombre: 'Especulativa', beta: 1.6, idio: 0.12 }
  };
  const BARRIOS = ['el centro urbano en reconstrucción', 'la zona caliente', 'La Cañada', 'Pequeña Europa', 'Marina Superior',
    'la Urbanización Watson', 'Pequeña China', 'el antiguo barrio japonés', 'la antigua zona de combate', 'Night City Sur',
    'Heywood', 'la zona industrial de Heywood', 'Nuevo Westbrook', 'North Oak', 'Charter Hill', 'Rancho Coronado',
    'el Parque de Pacífica', 'el Distrito de la Universidad'];
  const BANDAS = ['la Garra del Tigre', 'los Hijos del Vudú', 'los Inquisidores', 'los Ironsights', 'la Legión Cromada Roja',
    'Maelstrom', 'los Payasos', 'las Pirañas', 'los Vampiros Filarmónicos'];

  const CATALOG = [
    {
      id: 'kiji', tk: 'ARA.K', name: 'Arasaka · Facción Kiji', short: 'Arasaka Kiji', ex: 'ARA', sector: 'seguridad',
      sede: 'Tokio (Japón)', jefe: 'Hanako Arasaka', rostro: 'Hanako Arasaka', emp: '1.000.000 (todo el grupo)', barrio: 'el centro urbano en reconstrucción',
      desc: 'El Faisán Verde (雉): la vieja guardia que continúa el régimen de Saburo Arasaka, con Hanako como cara visible. Quiere reconciliarse en paz con los Nuevos Estados Unidos y conservar los contratos de seguridad que Arasaka subcontrata en secreto por todo el mundo, con tropas que visten el uniforme del cliente.',
      prod: ['seguridad corporativa', 'escoltas de élite', 'tropas subcontratadas'],
      act: ['su torre de Tokio', 'un centro de entrenamiento de la vieja guardia', 'un depósito encubierto en el centro urbano en reconstrucción'],
      riv: ['taka', 'hato', 'mti', 'dgrl'], rivx: [], beta: 1.0, xb: 0, idio: 0.05, p0: 412,
      color: '#3d9a50', glyph: '雉', faction: 'arasaka', fname: 'Kiji', fbird: 'el Faisán Verde'
    },
    {
      id: 'taka', tk: 'ARA.T', name: 'Arasaka · Facción Taka', short: 'Arasaka Taka', ex: 'ARA', sector: 'seguridad',
      sede: 'Tokio (Japón)', jefe: 'Yorinobu Arasaka', rostro: 'Yorinobu Arasaka', emp: 'Desconocido', barrio: 'el antiguo barrio japonés',
      desc: 'El Halcón (鷹): la facción renegada de Yorinobu, el segundo hijo de Saburo, que sobrevivió a la guerra poniendo un doble bajo las sondas del Asesino de Almas. Mientras su padre o la facción Kiji manden, va a seguir buscando su caída. Es el papel más volátil del grupo.',
      prod: ['operaciones encubiertas', 'protección para clientes que nadie más acepta', 'inteligencia corporativa'],
      act: ['un piso franco en el antiguo barrio japonés', 'un laboratorio clandestino en Pequeña China', 'un depósito encubierto en la zona caliente'],
      riv: ['kiji', 'hato', 'mti'], rivx: [], beta: 1.35, xb: 0, idio: 0.09, p0: 188,
      color: '#c97b1a', glyph: '鷹', faction: 'arasaka', fname: 'Taka', fbird: 'el Halcón'
    },
    {
      id: 'hato', tk: 'ARA.H', name: 'Arasaka · Facción Hato', short: 'Arasaka Hato', ex: 'ARA', sector: 'seguridad',
      sede: 'Tokio (Japón)', jefe: 'La Arasaka nacida en EE. UU.', rostro: 'Michiko Sanderson', emp: 'Desconocido', barrio: 'Marina Superior',
      desc: 'La Paloma (鳩): la facción aliada con la Arasaka nacida en Estados Unidos, que usa a Michiko Sanderson, nieta de Saburo, como testaferro para ganar legitimidad cuando el viejo muera. Michiko no quiere saber nada de las maquinaciones de su familia. Sigue en parte el pulso de Washington.',
      prod: ['consultoría de seguridad', 'escoltas para socios estadounidenses', 'lobby en Washington'],
      act: ['sus oficinas de la costa oeste', 'una mansión de Marina Superior', 'un centro de datos en el Distrito de la Universidad'],
      riv: ['kiji', 'taka'], rivx: [], beta: 0.85, xb: 0.25, idio: 0.07, p0: 236,
      color: '#8aa4c0', glyph: '鳩', faction: 'arasaka', fname: 'Hato', fbird: 'la Paloma'
    },
    {
      id: 'zhrf', tk: 'ZHRF', name: 'Zhirafa Fabricación Técnica', short: 'Zhirafa', ex: 'EXT', sector: 'robotica',
      sede: 'Vladivostok (Rusia)', jefe: 'Artyom Sokolov', rostro: 'Artyom Sokolov', emp: '225.000', barrio: 'el centro urbano en reconstrucción',
      desc: 'Drones, robótica autónoma y maquinaria de construcción. Explotó con el GRAF3, un robot de obra barato y fácil de reparar, y hoy vende los drones de seguridad Savanna a gobiernos y corpos. Su CEO es un ex edgerunner y persisten los rumores de dinero de la Bratva.',
      prod: ['robots de obra GRAF3', 'drones Savanna Eagle', 'drones Savanna Panther'],
      act: ['las fábricas que le compró a la difunta Adrek Robotics', 'su taller de mecanoides en el centro urbano', 'su oficina de Night City'],
      riv: ['mti', 'sovl'], rivx: [], beta: 1.25, xb: 0, idio: 0.08, p0: 64, color: '#d9b334', glyph: 'Z'
    },
    {
      id: 'sovl', tk: 'SOVL', name: 'SovOil', short: 'SovOil', ex: 'EXT', sector: 'energia',
      sede: 'Moscú (Rusia)', jefe: 'Comité Central (composición desconocida)', rostro: 'Anatoly Novaragov', emp: '245.000', barrio: 'Pequeña Europa',
      desc: 'El Combinado Petrolero Neosoviético: sentado sobre los mayores yacimientos que quedan, sabe que el crudo se termina y se diversifica hacia minería, astilleros, CHOOH2, aviación e informática. Tiene una guerra pendiente con Petrochem y un rostro que juega sucio con los mejores.',
      prod: ['crudo siberiano', 'CHOOH2 bajo licencia', 'plásticos y sintéticos'],
      act: ['los yacimientos de Siberia', 'sus astilleros del Pacífico', 'su oficina de Night City'],
      riv: ['ptch', 'zhrf'], rivx: [], beta: 0.9, xb: 0, idio: 0.07, p0: 78, color: '#b8432b', glyph: 'S'
    },
    {
      id: 'biot', tk: 'BIOT', name: 'Biotechnica', short: 'Biotechnica', ex: 'AME', sector: 'biotec',
      sede: 'La Jolla (California)', jefe: 'Nicolo Loggagia', rostro: 'Nicolo Loggagia', emp: '36.256', barrio: 'el Distrito de la Universidad',
      desc: 'Ingeniería genética, microbiología y bioquímica. Tiene las patentes del CHOOH2 y cobra licencias a medio mundo, lo que la hace rica sin ser enorme. Su fundador quiere restaurar la biosfera con especies de reemplazo rediseñadas... y armadas.',
      prod: ['el CHOOH2', 'especies de reemplazo', 'cepas de trigo modificado'],
      act: ['sus laboratorios de La Jolla', 'su oficina de Night City', 'sus cultivos experimentales'],
      riv: ['ptch'], rivx: [], beta: 1.1, xb: 0, idio: 0.08, p0: 214, color: '#1aa59a', glyph: 'B'
    },
    {
      id: 'zgrt', tk: 'ZGRT', name: 'Ziggurat', short: 'Ziggurat', ex: 'AME', sector: 'datos',
      sede: 'Night City', jefe: 'UR', rostro: 'UR', emp: '115.000', barrio: 'el centro urbano en reconstrucción',
      desc: 'La columna vertebral de las comunicaciones de la Era del Rojo: montó la CitiNet y la reserva de datos de Night City, y vive de cobrarle al gobierno, vender datos y publicidad en Garden. Su expansión a Londres y Melbourne choca, a los tiros, con competidores locales.',
      prod: ['la CitiNet', 'Garden', 'Pregunta a Alex', 'BabelChat', 'ZPost'],
      act: ['la reserva de datos de Night City', 'sus nodos de la CitiNet', 'sus oficinas de Londres y Melbourne'],
      riv: ['n54'], rivx: ['WorldSat CommNet'], beta: 1.2, xb: 0, idio: 0.08, p0: 96, color: '#7a52d6', glyph: 'Z'
    },
    {
      id: 'mti', tk: 'MTI', name: 'Militech International', short: 'Militech', ex: 'MIL', sector: 'armas',
      sede: 'Washington D. C.', jefe: 'Gral. Donald Lundee (ret.)', rostro: 'la general Samantha Lee «Sammy Masacre Lee» Young', emp: '350.000 (+700.000 contratados por las FF. AA.)', barrio: 'Nuevo Westbrook',
      desc: 'El mayor fabricante y vendedor de armas del mundo y un ejército mercenario en las sombras. Nacionalizada por los Nuevos Estados Unidos, reconstruye en secreto su viejo rol mientras Lundee sigue tomándose la guerra contra Arasaka como algo personal.',
      prod: ['armamento militar', 'fusiles de asalto', 'blindados', 'munición inteligente'],
      act: ['su sede de Washington', 'su oficina de Night City', 'sus depósitos cerca de la Base militar de NorCal'],
      riv: ['kiji', 'taka', 'zhrf'], rivx: [], beta: 1.0, xb: 0, idio: 0.06, p0: 356, color: '#5b6672', glyph: 'M'
    },
    {
      id: 'ptch', tk: 'PTCH', name: 'Petrochem', short: 'Petrochem', ex: 'AME', sector: 'energia',
      sede: 'Dallas (Estado Libre de Texas)', jefe: 'Angus Youngblood', rostro: 'Angus Youngblood', emp: '338.000', barrio: 'la zona industrial de Heywood',
      desc: 'Mantiene el mundo andando: es el mayor productor de CHOOH2 (bajo licencia), dueña de millones de acres de trigo modificado y de más pozos que nadie, con un ejército digno de un país chico. Odia a Continental Brands y quiere tragarse a Biotechnica.',
      prod: ['CHOOH2', 'crudo y plásticos', 'trigo T. megasuavis'],
      act: ['sus pozos de Texas y Alaska', 'sus campos del Medio Oeste', 'su refinería de la zona industrial de Heywood'],
      riv: ['cntb', 'sovl', 'biot'], rivx: [], beta: 0.95, xb: 0, idio: 0.06, p0: 168, color: '#c8641b', glyph: 'P'
    },
    {
      id: 'cntb', tk: 'CNTB', name: 'Continental Brands', short: 'Continental Brands', ex: 'AME', sector: 'alimentos',
      sede: 'Tulsa (Oklahoma)', jefe: 'Olivia Forsythe', rostro: 'Olivia Forsythe', emp: '147.000', barrio: 'Heywood',
      desc: 'Alimentos y bebidas orgánicos y sintéticos. Nació robándole media agroindustria a Petrochem (y al juez). Su rostro, Olivia Forsythe, odia ser «la Reina del Pienso», la mascota de sus tiendas Oasis, que venden solo sus marcas y premian o castigan a barrios enteros con el programa de fidelidad Comunidad Oasis.',
      prod: ['pienso', 'ChocoPienso', 'Triti-Fizz', 'hamburguesas Moo-Moo'],
      act: ['sus tiendas Oasis', 'sus gasolineras CHOOH-4U', 'su planta de pienso de Heywood'],
      riv: ['ptch'], rivx: [], beta: 0.7, xb: 0, idio: 0.06, p0: 42, color: '#d6457e', glyph: 'C'
    },
    {
      id: 'rkln', tk: 'RKLN', name: 'Rocklin Augmentics', short: 'Rocklin', ex: 'AME', sector: 'ciberware',
      sede: 'Austin (Estado Libre de Texas)', jefe: 'Jacinda Hidalgo', rostro: 'Jacinda Hidalgo', emp: '125.000', barrio: 'Night City Sur',
      desc: 'Cibernética estadounidense robusta con diseño de autor: extremidades que se ven descaradamente artificiales y se venden como pan caliente. Sin plantas en el extranjero y con fama populista, arrastra la sospecha de experimentos ilegales con IA.',
      prod: ['ciberextremidades', 'mejoras endoestructurales', 'la serie de autor de Visser', 'la línea Hamilton Welch'],
      act: ['sus clínicas de Night City', 'sus plantas de Texas'],
      riv: [], rivx: ['Raven Microcybernetics', 'Kiroshi Optics'], beta: 1.3, xb: 0, idio: 0.08, p0: 122, color: '#2c7be5', glyph: 'R'
    },
    {
      id: 'n54', tk: 'N54', name: 'Network 54', short: 'Network 54', ex: 'AME', sector: 'medios',
      sede: 'Santa Fe (Nuevo México)', jefe: 'Michelle Dreyer', rostro: 'Michelle Dreyer', emp: '62.000', barrio: 'Charter Hill',
      desc: 'La cadena que monopoliza el canal 54 en todo el país: noticieros cada dos horas, series subvencionadas y realities armados. Su dueña, viuda del fundador, ya es casi por completo una conversión de cuerpo entero.',
      prod: ['News 54', '«Cocinando con pienso»', '«La pasión dorada»', '«Los rescatadores de la zona caliente»'],
      act: ['su filial de Night City', 'el rancho Fifty Pines'],
      riv: ['zgrt'], rivx: [], beta: 1.0, xb: 0, idio: 0.07, p0: 58, color: '#0e9ad6', glyph: '54'
    },
    {
      id: 'tti', tk: 'TTI', name: 'Trauma Team International', short: 'Trauma Team', ex: 'AME', sector: 'medicina',
      sede: 'Seattle (Washington)', jefe: 'Carrie Lachanan y Bob Jones', rostro: 'Carrie Lachanan y Bob Jones', emp: '15.000', barrio: 'Marina Superior',
      desc: 'Ambulancias blindadas y atención de emergencia para más de quince millones de clientes con tarjeta. Sobrevivió a la guerra como proveedor regional, corta de repuestos para sus AV-4 y de tecnomédicos. Cuanta más violencia hay, más tarjetas vende: le cuesta bajar y le cuesta subir.',
      prod: ['tarjetas Trauma Team', 'rescates en AV-4', 'enfermerías con quirófano'],
      act: ['su flota de AV-4', 'sus franquicias de Night City', 'su hangar de Marina Superior'],
      riv: [], rivx: [], beta: 0.35, xb: 0, idio: 0.006, p0: 148, color: '#1d4ed8', glyph: 'TT', special: 'trauma'
    },
    {
      id: 'dgrl', tk: 'DGRL', name: 'Danger Girl', short: 'Danger Girl', ex: 'AME', sector: 'investigacion',
      sede: 'Night City', jefe: 'Michiko Sanderson', rostro: 'Michiko Sanderson', emp: '1.800', barrio: 'Marina Superior',
      desc: 'Detectives privados para famosos y gente importante, con un logo rosa que engaña. Por detrás, Michiko Sanderson (de soltera, Arasaka) cumple su trato con la presidenta Kress: desmantelar cualquier operación de Arasaka en suelo estadounidense. Papel chico y muy nervioso.',
      prod: ['investigaciones para famosos', 'recuperación de personas y bienes', 'contrainteligencia'],
      act: ['su oficina de Night City', 'los archivos de la finca de New Westbrook'],
      riv: ['taka', 'kiji'], rivx: [], beta: 0.6, xb: 0, idio: 0.1, p0: 27, color: '#ff4fa3', glyph: 'DG'
    },
    /* ---- corpos medianas y chicas (las de mundo de Cyberpunk + algunas propias) ---- */
    {
      id: 'lazr', tk: 'LZRS', name: 'Lazarus Security', short: 'Lazarus', ex: 'AME', sector: 'seguridad',
      sede: 'Night City', jefe: 'La dirección de Lazarus', rostro: 'Un excomandante con cara de pocos amigos', emp: 'Unos pocos miles', barrio: 'el centro urbano en reconstrucción',
      desc: 'Contratista de seguridad privada de Night City. Custodia lugares como la Bolsa Mundial, la plaza de Network 54 y la torre de Trauma Team. No es Militech, pero cobra como si lo fuera.',
      prod: ['custodia de edificios', 'escoltas', 'patrullas privadas'], act: ['su cuartel del centro', 'la garita de la plaza de Network 54', 'un depósito de vehículos en Heywood'],
      riv: ['mti', 'kiji'], rivx: [], beta: 0.9, xb: 0, idio: 0.06, p0: 64, color: '#7d8a99', glyph: 'LZ'
    },
    {
      id: 'malo', tk: 'MALO', name: 'Malorian Arms', short: 'Malorian', ex: 'AME', sector: 'armas',
      sede: 'Night City', jefe: 'Una familia de armeros', rostro: 'Una diseñadora de armas que no da entrevistas', emp: 'Unos cientos', barrio: 'Pequeña Europa',
      desc: 'Armería de autor: pocas armas, carísimas y famosas. La pistola de Johnny Silverhand salió de su taller. Vive de su leyenda y de los coleccionistas.',
      prod: ['pistolas de autor', 'armas a medida'], act: ['su taller de Pequeña Europa', 'su sala de exhibición en Charter Hill'],
      riv: [], rivx: ['Militech', 'los fabricantes baratos'], beta: 1.1, xb: 0, idio: 0.1, p0: 88, color: '#b5302a', glyph: 'MA'
    },
    {
      id: 'kend', tk: 'KNDC', name: 'Kendachi', short: 'Kendachi', ex: 'EXT', sector: 'armas',
      sede: 'Japón', jefe: 'Un maestro forjador', rostro: 'Un espadachín publicitario', emp: 'Unos pocos miles', barrio: 'el antiguo barrio japonés',
      desc: 'Fabricante japonés de monoespadas y armas blancas de alta tecnología. Lujo para samuráis callejeros con ahorros.',
      prod: ['monokatanas', 'cuchillas de monofilamento'], act: ['su tienda del antiguo barrio japonés', 'su forja en Japón'],
      riv: [], rivx: ['Arasaka'], beta: 1.0, xb: 0.1, idio: 0.08, p0: 72, color: '#c9c9c9', glyph: 'KE'
    },
    {
      id: 'strn', tk: 'STRN', name: 'Sternmeyer', short: 'Sternmeyer', ex: 'EXT', sector: 'armas',
      sede: 'Alemania', jefe: 'Un directorio europeo', rostro: 'Un vocero con traje gris', emp: 'Unos miles', barrio: 'Pequeña Europa',
      desc: 'Armas europeas confiables y sin gracia. Le venden a policías, ejércitos chicos y a cualquiera con los papeles en orden.',
      prod: ['fusiles de asalto', 'armamento policial'], act: ['su oficina de ventas en Pequeña Europa', 'su fábrica en Alemania'],
      riv: ['mti'], rivx: [], beta: 0.9, xb: 0.2, idio: 0.05, p0: 95, color: '#4a5a3a', glyph: 'SM'
    },
    {
      id: 'rcyh', tk: 'RCYH', name: 'Recicladora Heywood', short: 'Recicladora Heywood', ex: 'AME', sector: 'otro',
      sede: 'Night City', jefe: 'Una cooperativa que se hizo corpo', rostro: 'La Tía Marga, dueña de medio Heywood', emp: 'Unos cientos', barrio: 'la zona industrial de Heywood',
      desc: 'Compra chatarra, autos quemados y ciberware usado de la zona de combate, y lo vende por kilo. Negocio aburrido, sucio y que nunca para.',
      prod: ['metal reciclado', 'repuestos usados', 'ciberware de segunda mano'], act: ['su playa de chatarra en Heywood', 'una prensa hidráulica en la zona industrial'],
      riv: [], rivx: ['los Maelstrom, que le roban la mercadería'], beta: 0.7, xb: 0, idio: 0.04, p0: 22, color: '#8a6d3b', glyph: 'RH'
    },
    {
      id: 'puls', tk: 'PULS', name: 'Pulso Records', short: 'Pulso', ex: 'AME', sector: 'medios',
      sede: 'Night City', jefe: 'Un productor que fue rockerboy', rostro: 'La banda del momento', emp: 'Unos cientos', barrio: 'la zona caliente',
      desc: 'Sello de música y braindance para rockerboys de la calle. Si la banda pega, la acción vuela; si se separa, se hunde con ella.',
      prod: ['discos de rockerboys', 'braindance de recitales'], act: ['su estudio en la zona caliente', 'un club en Pequeña China'],
      riv: ['n54'], rivx: [], beta: 1.3, xb: 0, idio: 0.12, p0: 18, color: '#e83fb0', glyph: 'PU'
    },
    {
      id: 'hidp', tk: 'HIDP', name: 'Hidropónicas del Pacífico', short: 'Hidropónicas', ex: 'AME', sector: 'alimentos',
      sede: 'Night City', jefe: 'Una ingeniera agrónoma', rostro: 'Una ingeniera agrónoma', emp: 'Unos cientos', barrio: 'el Parque de Pacífica',
      desc: 'Granjas verticales en edificios abandonados de Pacífica. Verdura fresca de verdad para los que pueden pagar algo mejor que el pienso.',
      prod: ['verdura fresca', 'algas comestibles'], act: ['su torre de cultivo en Pacífica', 'un invernadero en Rancho Coronado'],
      riv: ['cntb', 'biot'], rivx: [], beta: 0.6, xb: 0, idio: 0.04, p0: 31, color: '#3fae5a', glyph: 'HP'
    },
    {
      id: 'crzn', tk: 'CRZN', name: 'Cruz Neón Seguros', short: 'Cruz Neón', ex: 'AME', sector: 'finanzas',
      sede: 'Night City', jefe: 'Un ex actuario de Trauma Team', rostro: 'Un vendedor de seguros que sonríe demasiado', emp: 'Unos cientos', barrio: 'Charter Hill',
      desc: 'Seguros contra robo, incendio y ciberpsicosis del vecino. Cubre todo menos lo que te termina pasando. Gana cuando la ciudad está tranquila.',
      prod: ['seguros de vida', 'pólizas contra robo'], act: ['sus oficinas de Charter Hill', 'un call center en Nuevo Westbrook'],
      riv: ['tti'], rivx: [], beta: 0.8, xb: 0, idio: 0.05, p0: 40, color: '#2be0e3', glyph: 'CN'
    }
  ];

  const DEFAULT_CFG = { startEd: 2000, fee: 0, ttT: 10, open: true, drift: 2, contagion: true, showPhase: false, ipo: true, plays: true, bank: true, loanOn: true, loanMax: 0.5, loanRate: 0.015, loanCall: 1, loanFee: 0.1 };

  function initialState(opts) {
    opts = opts || {};
    const corps = {}, order = [];
    for (const c of CATALOG) {
      const k = clone(c);
      k.price = k.p0; k.hist = [k.p0]; k.listed = 0;
      corps[k.id] = k; order.push(k.id);
    }
    return {
      v: 2, week: 0, start: opts.start || '2045-03-06',
      cfg: Object.assign({}, DEFAULT_CFG, opts.cfg || {}),
      ex: Object.fromEntries(EX_IDS.map(id => [id, initEx(id, EXCHANGES[id].fase0[0], EXCHANGES[id].fase0[1])])),
      corps, order, sum: []
    };
  }

  /* ---------------- fechas ---------------- */
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function weekDate(start, w) {
    const p = String(start || '2045-03-06').split('-').map(Number);
    const d = new Date(Date.UTC(p[0], (p[1] || 1) - 1, p[2] || 1));
    d.setUTCDate(d.getUTCDate() + 7 * w);
    return d.toISOString().slice(0, 10);
  }
  function dateParts(iso) {
    const p = String(iso).split('-').map(Number);
    const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return { dia: DIAS[d.getUTCDay()], n: p[2], mes: MESES[p[1] - 1], anio: p[0] };
  }
  const fechaLarga = iso => { const f = dateParts(iso); return f.dia + ' ' + f.n + ' de ' + f.mes + ' de ' + f.anio; };
  const fechaCorta = iso => { const f = dateParts(iso); return f.n + ' ' + f.mes.slice(0, 3) + ' ' + f.anio; };

  /* ---------------- simulación de una semana ---------------- */
  function trauma(e, R, n, T) {
    const small = 0.003 * corpShock(n);
    if (e <= T) return Math.min(-0.002, 0.4 * R + small);            // solo cae en lo peor, y bastante menos que el resto
    let base;
    if (e <= 10) base = 0.002 + 0.003 * (10 - e) / 9;                 // bear duro por encima del umbral (si la Mano Negra lo bajó)
    else if (e <= 20) base = 0.0015 + 0.0035 * (20 - e) / 9;         // bear: sube poco (más violencia, más tarjetas)
    else if (e <= 40) base = 0.0005 + 0.0025 * (e - 21) / 19;        // lateral: sube un pelito
    else if (e <= 50) base = 0.004 + 0.005 * (e - 41) / 9;           // bull: sube algo más
    else base = 0.008 + 0.007 * (e - 51) / 9;                        // bull duro: reticente a la suba
    return Math.max(0.0005, base + small);
  }

  function simulateWeek(state, opts) {
    opts = opts || {};
    const rng = opts.rng || makeRng(opts.seed);
    const cfg = Object.assign({}, DEFAULT_CFG, state.cfg || {});
    const week = state.week + 1;
    const nat = {};
    for (const id of EX_IDS) {
      const f = opts.force && Number(opts.force[id]);
      nat[id] = (f >= 1 && f <= 60) ? Math.round(f) : d60(rng);
    }
    const ex = {};
    for (const id of EX_IDS) {
      const s = state.ex[id], n = nat[id];
      const mods = [];
      const pm = phaseMod(s);
      if (pm) mods.push({ k: 'fase', label: 'Fase: ' + PHASES[s.phase].nombre, v: pm });
      if (cfg.drift) mods.push({ k: 'deriva', label: 'Deriva corporativa', v: Number(cfg.drift) || 0 });
      if (cfg.contagion !== false) {
        const os = others(id), c = clamp(Math.round(os.reduce((a, o) => a + contagion(nat[o]), 0) / os.length), -2, 2);
        if (c) mods.push({ k: 'contagio', label: 'Contagio de las otras bolsas', v: c });
      }
      if (s.pend) mods.push({ k: 'arrastre', label: s.pendWhy || 'Arrastre de la semana anterior', v: s.pend });
      const gm = opts.extra && Number(opts.extra[id]);
      if (gm) mods.push({ k: 'mano', label: 'Mano Negra', v: Math.round(gm) });
      for (const xm of (opts.exMods && opts.exMods[id]) || []) if (xm && xm.v) mods.push({ k: xm.k || 'mesa', label: xm.label || 'Mesa', v: Math.round(xm.v) });
      const tot = mods.reduce((a, m) => a + m.v, 0);
      const e = n === 1 ? 1 : n === 60 ? 60 : clamp(n + tot, 2, 59);
      const st = stepPhase(s, n, e);
      let R = baseReturn(e) * s.vol + (rng() * 2 - 1) * TUNE.noise * s.vol;
      R = clamp(R, -0.6, 0.6);
      if (s.level * (1 + R) < MIN_LEVEL) R = MIN_LEVEL / s.level - 1;
      ex[id] = {
        n, mods, tot, e, b: band(e), int: intensity(e), ev: st.ev, from: s.phase, to: st.next,
        pw: s.pw || 0, pend: st.pend, pendWhy: st.pendWhy, R, prev: s.level, level: Math.max(MIN_LEVEL, round2(s.level * (1 + R))),
        hint: rng() < 0.7
      };
    }
    const corps = {};
    const list = (state.order || []).filter(id => state.corps[id] && !state.corps[id].off);
    for (const id of list) {
      const c = state.corps[id];
      const f = opts.forceCorp && Number(opts.forceCorp[id]);
      const n = (f >= 1 && f <= 60) ? Math.round(f) : d60(rng);
      /* eventos de la partida: un golpe directo sobre el rendimiento, para que lo que pasó en la mesa se note sí o sí */
      const cmods = ((opts.corpMods && opts.corpMods[id]) || []).filter(x => x && x.v).map(x => ({ k: x.k || 'evento', label: x.label || 'Evento', v: Number(x.v) }));
      const evr = cmods.reduce((a, x) => a + x.v, 0), ce = n;
      const X = ex[c.ex] || ex.ARA, Y = crossR(ex, ex[c.ex] ? c.ex : 'ARA');
      let mkt = (c.beta == null ? 1 : c.beta) * X.R + (c.xb || 0) * Y;
      let idio = (c.idio == null ? 0.07 : c.idio) * corpShock(ce) + (rng() * 2 - 1) * 0.003 + evr;
      let r, why;
      if (c.special === 'trauma') {
        r = trauma(X.e, X.R, ce, cfg.ttT == null ? 10 : Number(cfg.ttT)) + evr;
        why = 'trauma'; mkt = r; idio = 0;
      } else {
        r = mkt + idio;
        why = Math.abs(idio) > Math.abs(mkt) ? 'corp' : 'mkt';
      }
      corps[id] = { n, e: ce, b: band(ce), mkt, idio, r, why, fac: 0, riv: 0 };
      if (cmods.length) { corps[id].mods = cmods; corps[id].evt = evr; }
    }
    /* lucha de facciones */
    let faction = null;
    const fac = list.filter(id => state.corps[id].faction);
    if (fac.length >= 2) {
      const sorted = fac.slice().sort((a, b) => corps[b].e - corps[a].e);
      const top = sorted[0], bot = sorted[sorted.length - 1];
      const spread = corps[top].e - corps[bot].e;
      if (spread >= 8) {
        const fb = 0.01 + 0.03 * spread / 59;
        corps[top].r += fb; corps[top].fac = fb;
        corps[bot].r -= fb; corps[bot].fac = -fb;
        faction = { top, bot, fb, spread };
      } else faction = { top: null, bot: null, fb: 0, spread, tregua: true };
    }
    /* golpes entre rivales */
    const links = [];
    for (const id of list) {
      const o = corps[id], c = state.corps[id];
      if (!(o.e <= 5 || o.e >= 56) || c.special === 'trauma') continue;
      const rivs = (c.riv || []).filter(k => corps[k] && k !== id && state.corps[k].special !== 'trauma');
      if (!rivs.length) continue;
      const rv = pick(rng, rivs);
      const eff = clamp(-0.3 * o.idio, -0.03, 0.03);
      corps[rv].r += eff; corps[rv].riv += eff;
      links.push({ from: id, to: rv, eff });
    }
    for (const id of list) {
      const o = corps[id], c = state.corps[id];
      o.r = clamp(o.r, -0.75, 1.5);
      o.prev = c.price;
      o.price = Math.max(MIN_PRICE, round2(c.price * (1 + o.r)));
      o.r = o.price / o.prev - 1;
      if (isBust(c, o.price)) o.bust = true;
    }
    /* salida a bolsa: de vez en cuando entra una corpo nueva (más seguido si alguna acaba de quebrar) */
    let ipo = null;
    if (cfg.ipo !== false) {
      const pool = IPO_POOL.filter(x => !state.corps[x.id]);
      const recent = (state.order || []).some(k => state.corps[k] && state.corps[k].bankrupt && week - state.corps[k].bankrupt <= 8);
      if (pool.length && rng() < (opts.forceIpo ? 1 : recent ? 0.25 : 0.03)) {
        const x = pick(rng, pool);
        ipo = { id: x.id, price: round2(20 + rng() * 60) };
      }
    }
    return {
      week, date: weekDate(state.start, week), seed: rng.seed, newsSeed: Math.floor(rng() * 4294967296), ttT: cfg.ttT,
      ex, corps, faction, links, ipo, edited: false
    };
  }

  /* Recalcula niveles y precios después de que la Mano Negra edita porcentajes. */
  function recalc(state, d) {
    for (const id of EX_IDS) {
      const x = d.ex[id]; if (!x || !state.ex[id]) continue;
      x.R = Math.max(MIN_R, Number(x.R) || 0);
      x.prev = state.ex[id].level; x.level = Math.max(MIN_LEVEL, round2(x.prev * (1 + x.R)));
      x.R = x.level / x.prev - 1;
    }
    for (const id in d.corps) {
      const o = d.corps[id], c = state.corps[id]; if (!c) continue;
      o.r = Math.max(MIN_R, Number(o.r) || 0);
      o.prev = c.price; o.price = Math.max(MIN_PRICE, round2(c.price * (1 + o.r)));
      o.r = o.price / o.prev - 1;
    }
    return d;
  }

  function summaryOf(d) {
    const s = { w: d.week, d: d.date };
    for (const id of EX_IDS) {
      const x = d.ex[id]; if (!x) continue;
      s[id] = { n: x.n, tot: x.tot, e: x.e, b: x.b, ev: x.ev, f: x.from, t: x.to, R: Math.round(x.R * 1e5) / 1e5, L: x.level };
    }
    return s;
  }

  /* Aplica un borrador publicado. Devuelve el estado nuevo y lo necesario para deshacer. */
  function applyDraft(state, d) {
    const s = clone(state);
    const undo = { ex: {}, prices: {}, week: state.week };
    for (const id of EX_IDS) {
      const e = s.ex[id], x = d.ex[id];
      if (!e || !x) continue;
      undo.ex[id] = { level: e.level, phase: e.phase, pw: e.pw, pend: e.pend, pendWhy: e.pendWhy, vol: e.vol, vix: e.vix, rlo: e.rlo, rhi: e.rhi, peak: e.peak };
      const L = Math.max(MIN_LEVEL, round2(e.level * (1 + x.R)));
      x.level = L;
      e.level = L; e.hist.push(L); e.ph.push(x.from);
      if (x.to !== e.phase) {
        e.phase = x.to; e.pw = 0;
        if (x.to === 'acum' || x.to === 'dist') { e.rlo = L; e.rhi = L; }
      } else {
        e.pw = (e.pw || 0) + 1;
        if (e.phase === 'acum' || e.phase === 'dist') { e.rlo = Math.min(e.rlo, L); e.rhi = Math.max(e.rhi, L); }
      }
      e.pend = x.pend || 0; e.pendWhy = x.pendWhy || '';
      e.vol = nextVol(e.vol, x.R);
      e.vix = vixOf(e.vol, x.R);
      e.peak = Math.max(e.peak, L);
    }
    for (const id of s.order) {
      const c = s.corps[id]; if (!c) continue;
      undo.prices[id] = c.price;
      if (d.corps[id]) c.price = Math.max(MIN_PRICE, Number(d.corps[id].price) || MIN_PRICE);
      if (d.corps[id] && !c.off && isBust(c, c.price)) {       // quiebra: la acción pasa a valer cero
        c.off = true; c.bankrupt = d.week; c.price = 0;
        (undo.bust = undo.bust || []).push(id);
      }
      c.hist.push(c.price);
    }
    if (d.ipo && !s.corps[d.ipo.id]) {
      const x = IPO_POOL.find(z => z.id === d.ipo.id);
      if (x) {
        s.corps[x.id] = Object.assign(clone(x), { price: d.ipo.price, p0: d.ipo.price, hist: [d.ipo.price], listed: d.week, ipo: d.week });
        s.order.push(x.id); undo.ipo = x.id;
      }
    }
    s.week = d.week;
    s.sum.push(summaryOf(d));
    return { state: s, undo };
  }

  function undoWeek(state, undo) {
    const s = clone(state);
    if (!s.week) return s;
    if (undo && undo.ipo && s.corps[undo.ipo]) { delete s.corps[undo.ipo]; s.order = s.order.filter(k => k !== undo.ipo); }
    for (const id of (undo && undo.bust) || []) if (s.corps[id]) { s.corps[id].off = false; delete s.corps[id].bankrupt; }
    for (const id of EX_IDS) {
      const e = s.ex[id], u = undo && undo.ex && undo.ex[id];
      if (!e) continue;
      if (e.hist.length > 1) { e.hist.pop(); e.ph.pop(); }
      if (u) Object.assign(e, u); else e.level = e.hist[e.hist.length - 1];
    }
    for (const id of s.order) {
      const c = s.corps[id]; if (!c) continue;
      if (c.listed >= s.week) { c.listed = s.week - 1; continue; }
      if (c.hist.length > 1) c.hist.pop();
      c.price = (undo && undo.prices && undo.prices[id] != null) ? undo.prices[id] : c.hist[c.hist.length - 1];
    }
    s.sum.pop();
    s.week -= 1;
    return s;
  }

  /* Un mercado abierto antes de las 4 bolsas no tiene AME ni EXT. */
  const isLegacy = st => !st || !st.ex || EX_IDS.some(id => !st.ex[id]);
  const MIN_PRE = 12;

  /* ---------------- cuentas ---------------- */
  function holdingsValue(acc, state) {
    let v = 0;
    const pos = (acc && acc.pos) || {};
    for (const id in pos) { const c = state.corps[id]; if (c && pos[id] && pos[id].q > 0) v += pos[id].q * c.price; }
    return round2(v);
  }
  const totalValue = (acc, state) => round2((Number(acc && acc.ed) || 0) + holdingsValue(acc, state) - (Number(acc && acc.loan) || 0));

  /* Ejecuta una orden a mercado sobre una copia de la cuenta. */
  function trade(acc, state, corpId, side, qty, by) {
    const c = state.corps[corpId];
    qty = Math.floor(Number(qty));
    if (!c) throw new Error('Esa corpo no cotiza.');
    if (c.off) throw new Error('La cotización de ' + c.short + ' está suspendida.');
    if (!(qty > 0)) throw new Error('La cantidad tiene que ser un número entero mayor que cero.');
    const a = clone(acc || {});
    a.pos = a.pos || {}; a.log = a.log || []; a.ed = Number(a.ed) || 0;
    const fee = Math.max(0, Number(state.cfg && state.cfg.fee) || 0) / 100;
    const p = c.price;
    const pos = a.pos[corpId] || { q: 0, c: 0 };
    let ed;
    if (side === 'C') {
      const cost = round2(qty * p * (1 + fee));
      if (cost > a.ed + 1e-9) throw new Error('No te alcanza: necesitás ' + money(cost) + ' y tenés ' + money(a.ed) + '.');
      a.ed = round2(a.ed - cost); pos.q += qty; pos.c = round2(pos.c + cost); ed = -cost;
    } else if (side === 'V') {
      if (qty > pos.q) throw new Error('Solo tenés ' + pos.q + ' títulos de ' + c.short + '.');
      const avg = pos.q ? pos.c / pos.q : 0;
      const got = round2(qty * p * (1 - fee));
      a.ed = round2(a.ed + got); pos.c = round2(pos.c - avg * qty); pos.q -= qty; ed = got;
      if (pos.q === 0) pos.c = 0;
    } else throw new Error('Operación desconocida.');
    a.pos[corpId] = pos;   // q = 0 se guarda igual: las escrituras parciales fusionan objetos
    a.log.unshift({ t: Date.now(), w: state.week, k: side, id: corpId, q: qty, p, ed, by: by || null });
    if (a.log.length > 80) a.log.length = 80;
    return a;
  }

  /* ---------------- formato ---------------- */
  let NF2, NF0;
  try { NF2 = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); NF0 = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }); }
  catch (e) { NF2 = { format: x => x.toFixed(2) }; NF0 = { format: x => String(Math.round(x)) }; }
  const num2 = x => NF2.format(Number(x) || 0);
  const num0 = x => NF0.format(Number(x) || 0);
  const money = x => num2(x) + ' Ed';
  const pct = (r, digits) => {
    const v = (Number(r) || 0) * 100, dg = digits == null ? 1 : digits;
    const s = Math.abs(v).toFixed(dg).replace('.', ',');
    return (v > 0.00001 ? '+' : v < -0.00001 ? '−' : '') + s + ' %';
  };
  const pctAbs = (r, digits) => Math.abs((Number(r) || 0) * 100).toFixed(digits == null ? 1 : digits).replace('.', ',') + ' %';

  /* ---------------- quiebras y salidas a bolsa ---------------- */
  /* Quiebra si la acción perdió el 95 % de su precio de estreno. Las facciones de Arasaka no quiebran: la familia se cubre. */
  const isBust = (c, price) => !c.faction && price <= Math.max(1, 0.05 * (Number(c.p0) || (c.hist && c.hist[0]) || 0));
  const IPO_POOL = [
    { id: 'kang', tk: 'KTAO', name: 'Kang Tao', short: 'Kang Tao', ex: 'EXT', sector: 'armas', sede: 'Shanghái (China)', jefe: 'El consejo de Kang Tao', rostro: 'Una vocera que nunca da su nombre', barrio: 'Pequeña China',
      desc: 'Fabricante chino de armas inteligentes que quiere un pie firme en Night City. Sus balas doblan esquinas; sus abogados, también.', prod: ['armas inteligentes', 'balas guiadas'], act: ['un depósito en Pequeña China', 'su planta de Shanghái'], riv: [], rivx: ['Militech', 'Arasaka'], beta: 1.3, xb: 0.1, idio: 0.09, color: '#d4a017', glyph: 'KT' },
    { id: 'kiro', tk: 'KIRO', name: 'Kiroshi Optics', short: 'Kiroshi', ex: 'EXT', sector: 'ciberware', sede: 'Tokio (Japón)', jefe: 'La dirección de Kiroshi', rostro: 'Un ingeniero con ojos de catálogo', barrio: 'el antiguo barrio japonés',
      desc: 'Ciberópticas japonesas de gama alta. Medio Night City mira el mundo a través de sus lentes.', prod: ['ciberópticas', 'implantes oculares'], act: ['su clínica de implantes en el antiguo barrio japonés', 'su laboratorio de Tokio'], riv: [], rivx: ['la competencia barata'], beta: 1.1, xb: 0.1, idio: 0.08, color: '#4fa3e0', glyph: 'KI' },
    { id: 'orba', tk: 'ORBA', name: 'Orbital Air', short: 'Orbital Air', ex: 'AME', sector: 'transporte', sede: 'Night City', jefe: 'El directorio de Orbital Air', rostro: 'Una ex astronauta convertida en vendedora', barrio: 'Rancho Coronado',
      desc: 'Vuelos suborbitales y carga a órbita. Promete conectar Night City con la Cristalpalast en menos de una hora.', prod: ['vuelos suborbitales', 'lanzamientos de carga'], act: ['su puerto de lanzamiento en las afueras', 'un hangar en Rancho Coronado'], riv: [], rivx: [], beta: 1.2, xb: 0, idio: 0.1, color: '#9b7cf2', glyph: 'OA' },
    { id: 'dyna', tk: 'DYNA', name: 'Dynalar Technologies', short: 'Dynalar', ex: 'AME', sector: 'ciberware', sede: 'Night City', jefe: 'Un fundador que no sale de su torre', rostro: 'Un atleta con dos brazos de la marca', barrio: 'Nuevo Westbrook',
      desc: 'Ciberbrazos y prótesis deportivas para los que pueden pagarlas. Crece rápido y se endeuda más rápido todavía.', prod: ['ciberbrazos', 'prótesis deportivas'], act: ['su fábrica de Nuevo Westbrook', 'una clínica en Charter Hill'], riv: ['rkln'], rivx: ['Rocklin Augmentics'], beta: 1.4, xb: 0, idio: 0.11, color: '#e05a8a', glyph: 'DY' },
    { id: 'tsun', tk: 'TSUN', name: 'Tsunami Defense Systems', short: 'Tsunami', ex: 'EXT', sector: 'armas', sede: 'Tokio (Japón)', jefe: 'Un general retirado', rostro: 'Un general retirado con muchas medallas', barrio: 'la antigua zona de combate',
      desc: 'Armamento pesado japonés que se vende a quien pague, sin preguntar de qué lado está.', prod: ['armamento pesado', 'torretas automáticas'], act: ['un campo de pruebas en la antigua zona de combate', 'su planta de Osaka'], riv: [], rivx: ['Militech'], beta: 1.25, xb: 0.1, idio: 0.09, color: '#2bb3a0', glyph: 'TS' },
    { id: 'budg', tk: 'BUDA', name: 'Budget Arms', short: 'Budget Arms', ex: 'AME', sector: 'armas', sede: 'Night City', jefe: 'Un vendedor con mucha labia', rostro: 'Un vendedor con mucha labia', barrio: 'Heywood',
      desc: 'Pistolas baratas que a veces disparan. El arma favorita de los que no tienen otra.', prod: ['pistolas baratas', 'munición de dudosa calidad'], act: ['su taller de Heywood', 'un depósito en la zona industrial de Heywood'], riv: [], rivx: ['Militech'], beta: 1.5, xb: 0, idio: 0.12, color: '#b08850', glyph: 'BA' }
  ];

  /* ---------------- economía de las cuentas ---------------- */
  const DIV_EVERY = 13;   // dividendos cada trimestre
  /* Dividendo anual: las corpos tranquilas reparten más; las volátiles reinvierten todo. */
  const divYield = c => c.div != null ? Number(c.div) : c.special === 'trauma' ? 0.04 : (c.idio == null ? 0.07 : c.idio) <= 0.05 ? 0.05 : (c.idio == null ? 0.07 : c.idio) <= 0.07 ? 0.02 : 0;
  const LOAN = { max: 0.5, rate: 0.015, call: 1, fee: 0.1 };
  /* Condiciones del préstamo: las define la Mano Negra en Ajustes. */
  function loanCfg(st) {
    const c = (st && st.cfg) || {}, n = (v, d) => (v == null || !isFinite(Number(v))) ? d : Number(v);
    return { on: c.loanOn !== false, max: n(c.loanMax, LOAN.max), rate: n(c.loanRate, LOAN.rate), call: n(c.loanCall, LOAN.call), fee: n(c.loanFee, LOAN.fee) };
  }
  const ORDER_T = { lim: 'Comprar si baja a', stop: 'Vender si cae a', tp: 'Vender si sube a' };
  const MAX_ORDERS = 6;
  const netWorth = (a, st) => totalValue(a, st);
  const loanRoom = (a, st) => { const L = loanCfg(st); return L.on ? Math.max(0, round2(L.max * Math.max(0, netWorth(a, st)) - (Number(a.loan) || 0))) : 0; };
  function borrow(acc, st, amt) {
    const a = clone(acc || {}); amt = round2(Number(amt));
    if (!(amt > 0)) throw new Error('Poné un monto mayor que cero.');
    if (!loanCfg(st).on) throw new Error('La Mano Negra cerró los préstamos.');
    const room = loanRoom(a, st);
    if (amt > room + 1e-9) throw new Error('El fixer te presta como mucho ' + money(room) + ' más.');
    a.ed = round2((Number(a.ed) || 0) + amt); a.loan = round2((Number(a.loan) || 0) + amt);
    a.log = [{ t: Date.now(), w: st.week, k: 'P', ed: amt }].concat(a.log || []).slice(0, 80);
    return a;
  }
  function repay(acc, st, amt) {
    const a = clone(acc || {}); amt = round2(Math.min(Number(amt), Number(a.loan) || 0));
    if (!(amt > 0)) throw new Error('No tenés deuda para devolver.');
    if (amt > (Number(a.ed) || 0) + 1e-9) throw new Error('No te alcanza el efectivo: tenés ' + money(a.ed) + '.');
    a.ed = round2(a.ed - amt); a.loan = round2(a.loan - amt); if (a.loan < 0.01) a.loan = 0;
    a.log = [{ t: Date.now(), w: st.week, k: 'B', ed: -amt }].concat(a.log || []).slice(0, 80);
    return a;
  }
  function addOrder(acc, st, o) {
    const a = clone(acc || {}), c = st.corps[o.id];
    const px = round2(Number(o.px)), q = Math.floor(Number(o.q));
    if (!c || c.off) throw new Error('Esa corpo no cotiza.');
    if (!ORDER_T[o.type]) throw new Error('Tipo de orden desconocido.');
    if (!(px > 0) || !(q > 0)) throw new Error('Poné un precio y una cantidad mayores que cero.');
    a.orders = (a.orders || []).slice();
    if (a.orders.length >= MAX_ORDERS) throw new Error('Podés tener hasta ' + MAX_ORDERS + ' órdenes a la vez.');
    a.orders.push({ id: o.id, type: o.type, px, q, t: Date.now(), w: st.week });
    return a;
  }
  /* Cierre de semana de una cuenta: quiebras, dividendos, órdenes automáticas, intereses y cobradores. */
  function settleAccount(acc, st, d) {
    let a = clone(acc || {});
    a.ed = Number(a.ed) || 0; a.pos = a.pos || {}; a.log = a.log || [];
    const w = st.week, notes = [], L = (x) => { a.log.unshift(Object.assign({ t: Date.now(), w }, x)); };
    for (const k in a.pos) {
      const c = st.corps[k], p = a.pos[k];
      if (c && c.bankrupt === w && p && p.q > 0) { L({ k: 'Q', id: k, q: p.q, ed: 0 }); a.pos[k] = { q: 0, c: 0 }; notes.push({ k: 'bust', id: k }); }
    }
    if (w % DIV_EVERY === 0) for (const k in a.pos) {
      const c = st.corps[k], p = a.pos[k];
      if (!c || c.off || !p || !(p.q > 0)) continue;
      const amt = round2(p.q * c.price * divYield(c) / 4);
      if (amt >= 0.01) { a.ed = round2(a.ed + amt); L({ k: 'D', id: k, q: p.q, ed: amt }); }
    }
    const keep = [];
    for (const o of a.orders || []) {
      const c = st.corps[o.id];
      if (!c || c.off) { L({ k: 'Z', id: o.id, q: o.q, ed: 0, note: 'La corpo dejó de cotizar' }); continue; }
      const hit = o.type === 'lim' ? c.price <= o.px : o.type === 'stop' ? c.price <= o.px : c.price >= o.px;
      if (!hit) { keep.push(o); continue; }
      try {
        const side = o.type === 'lim' ? 'C' : 'V';
        const have = (a.pos[o.id] && a.pos[o.id].q) || 0;
        const q = side === 'V' ? Math.min(o.q, have) : o.q;
        a = trade(a, st, o.id, side, q, null); a.log[0].auto = true;
      } catch (e) { L({ k: 'Z', id: o.id, q: o.q, ed: 0, note: e.message }); }
    }
    a.orders = keep;
    const LC = loanCfg(st);
    if (a.loan > 0) {
      const i = round2(a.loan * LC.rate);
      a.loan = round2(a.loan + i);   // el interés no se anota en movimientos: se ve en la deuda
      const gross = a.ed + holdingsValue(a, st), net = gross - a.loan;
      if (a.loan > LC.call * Math.max(0, net)) {
        let need = Math.max(0, a.loan - LC.max * Math.max(0, net)), fee = round2(need * LC.fee), paid = 0;
        const sells = Object.keys(a.pos).filter(k => a.pos[k].q > 0 && st.corps[k] && !st.corps[k].off).sort((x, y) => a.pos[y].q * st.corps[y].price - a.pos[x].q * st.corps[x].price);
        for (const k of sells) {
          if (a.ed >= need + fee) break;
          const c = st.corps[k], q = Math.min(a.pos[k].q, Math.ceil((need + fee - a.ed) / c.price));
          const avg = a.pos[k].c / a.pos[k].q;
          a.ed = round2(a.ed + q * c.price); a.pos[k] = { q: a.pos[k].q - q, c: round2(a.pos[k].c - avg * q) };
          if (a.pos[k].q === 0) a.pos[k].c = 0;
        }
        paid = round2(Math.min(a.ed, need + fee));
        a.ed = round2(a.ed - paid);
        a.loan = round2(Math.max(0, a.loan - Math.max(0, paid - fee)));
        L({ k: 'M', ed: -paid, note: 'Los cobradores vendieron lo necesario y se quedaron con ' + money(fee) + ' de comisión' });
        notes.push({ k: 'margin', paid });
      }
    }
    if (a.log.length > 80) a.log.length = 80;
    return { a, notes };
  }

  /* ---------------- la mesa: jugadas de los jugadores y eventos de la partida ---------------- */
  /* Tirada de Cyberpunk RED: ESTADÍSTICA + Habilidad + 1d10 (+ Suerte) contra una dificultad (DV). */
  const PLAYS = {
    mover: { nombre: 'Mover una bolsa', desc: 'Plantar rumores, sobornar analistas o convencer a un periodista para empujar una bolsa.', target: 'ex', dir: true,
      skills: [['calle', 'FRI', 'Conocimiento de la calle'], ['sobornar', 'FRI', 'Sobornar'], ['persuasion', 'FRI', 'Persuasión'], ['conversacion', 'EMP', 'Conversación']] },
    hackear: { nombre: 'Hackear una bolsa', desc: 'Meterse en los servidores y tocar los números. Más difícil, el doble de efecto, y si sale muy mal aparece Netwatch.', target: 'ex', dir: true, dvPlus: 4, mult: 2,
      skills: [['electronica', 'TEC', 'Electrónica/Tecnología de seguridad']] },
    leer: { nombre: 'Leer una bolsa', desc: 'Leer el mercado para saber cómo viene la semana que viene en una bolsa.', target: 'ex',
      skills: [['negocios', 'INT', 'Negocios']] },
    auditar: { nombre: 'Auditar una corpo', desc: 'Revisar los libros de una corpo para saber si sube o baja la semana que viene.', target: 'corp',
      skills: [['contabilidad', 'INT', 'Contabilidad']] }
  };
  const PLAY_OUT = { crit: 'Crítico', big: 'Éxito amplio', ok: 'Éxito', fail: 'Fallo', bad: 'Pifia' };
  const PLAY_CAP = 8;             // tope de lo que las jugadas mueven una bolsa por semana, sumadas
  const EVT_LV = {                // intensidad de los eventos de la partida
    '-3': { nombre: 'Golpe brutal', ex: -15, corp: -0.25 }, '-2': { nombre: 'Golpe fuerte', ex: -10, corp: -0.12 }, '-1': { nombre: 'Golpe leve', ex: -5, corp: -0.05 },
    '1': { nombre: 'Empujón leve', ex: 5, corp: 0.05 }, '2': { nombre: 'Empujón fuerte', ex: 10, corp: 0.12 }, '3': { nombre: 'Empujón brutal', ex: 15, corp: 0.25 }
  };
  function playDV(p, state) {
    const K = PLAYS[p.kind] || {};
    let dv = 15;
    if (K.target === 'ex' && (p.target === 'ARA' || p.target === 'MIL')) dv = 17;   // a los gigantes cuesta más moverlos
    return dv + (K.dvPlus || 0);
  }
  function playResult(p, state) {
    const K = PLAYS[p && p.kind]; if (!K) return null;
    const d10 = clamp(Math.round(Number(p.d10) || 0), 1, 10);
    const total = (Math.round(Number(p.stat) || 0)) + (Math.round(Number(p.lvl) || 0)) + d10 + Math.max(0, Math.round(Number(p.luck) || 0));
    const dv = playDV(p, state), margin = total - dv;
    const out = d10 === 1 || margin <= -5 ? 'bad' : d10 === 10 ? 'crit' : margin >= 5 ? 'big' : margin >= 0 ? 'ok' : 'fail';
    const res = { total, dv, margin, out, outName: PLAY_OUT[out], mod: 0, intel: null, netwatch: false };
    if (K.dir) {
      const base = { crit: 6, big: 4, ok: 2, fail: 0, bad: p.kind === 'hackear' ? 0 : -2 }[out] * (out === 'bad' ? 1 : (K.mult || 1));
      res.mod = base * (p.dir === 'down' ? -1 : 1);
      res.netwatch = p.kind === 'hackear' && out === 'bad';
    } else res.intel = out === 'bad' ? 'false' : out === 'fail' ? null : out === 'crit' ? 'exact' : 'true';
    return res;
  }
  /* Junta eventos y jugadas aprobadas en modificadores para simulateWeek. */
  function tableOpts(state, events, plays) {
    const exMods = {}, corpMods = {}, sum = {};
    for (const p of plays || []) {
      const r = playResult(p, state);
      if (!r || !r.mod || !state.ex[p.target]) continue;
      sum[p.target] = (sum[p.target] || 0) + r.mod;
    }
    for (const id in sum) {
      const v = clamp(sum[id], -PLAY_CAP, PLAY_CAP);
      if (v) (exMods[id] = exMods[id] || []).push({ k: 'jugadas', label: 'Jugadas de la mesa', v });
    }
    for (const e of events || []) {
      const lv = EVT_LV[String(e.imp)]; if (!lv) continue;
      const [kind, id] = String(e.target || '').split(':');
      const label = 'Evento: ' + lv.nombre;
      if (kind === 'ex' && state.ex[id]) (exMods[id] = exMods[id] || []).push({ k: 'evento', label, v: lv.ex });
      else if (kind === 'corp' && state.corps[id]) (corpMods[id] = corpMods[id] || []).push({ k: 'evento', label, v: lv.corp });
    }
    return { exMods, corpMods };
  }
  /* Qué le dice la fuente al jugador, a partir del borrador de la semana. */
  function playIntel(p, res, state, d, rng) {
    if (!res || !res.intel) return null;
    rng = rng || Math.random;
    if (p.kind === 'leer') {
      const x = d.ex[p.target]; if (!x) return null;
      const name = EXCHANGES[p.target].nombre;
      let b = x.b;
      if (res.intel === 'false') { const o = Object.keys(BANDS).filter(k => k !== b); b = o[Math.floor(rng() * o.length)]; }
      return 'Tu fuente dice que la ' + name + ' viene ' + BANDS[b].lectura + (res.intel === 'exact' ? ', y te pasa el número exacto: la tirada efectiva va a ser ' + x.e + '.' : '.');
    }
    if (p.kind === 'auditar') {
      const o = d.corps[p.target], c = state.corps[p.target]; if (!o || !c) return null;
      let up = o.r >= 0;
      if (res.intel === 'false') up = !up;
      return 'Los libros de ' + (c.short || c.name) + ' dicen que la semana que viene ' + (up ? 'sube' : 'baja') + (res.intel === 'exact' ? ', más o menos un ' + pctAbs(Math.round(Math.abs(o.r) * 50) / 50 || 0.01) + '.' : '.');
    }
    return null;
  }

  Object.assign(NC, {
    PLAYS, PLAY_OUT, PLAY_CAP, EVT_LV, playDV, playResult, tableOpts, playIntel,
    IPO_POOL, isBust, DIV_EVERY, divYield, LOAN, loanCfg, ORDER_T, MAX_ORDERS, loanRoom, borrow, repay, addOrder, settleAccount,
    makeRng, d60, pick, clamp, round2, clone,
    TUNE, BANDS, band, intensity, baseReturn, corpShock,
    PHASES, EVENTS, phaseMod, stepPhase, contagion, nextVol, vixOf,
    EXCHANGES, EX_IDS, other, others, crossR, isLegacy, MIN_PRE, MIN_PRICE, MIN_LEVEL, MIN_R, SECTORS, RISK, BARRIOS, BANDAS, CATALOG, DEFAULT_CFG,
    initialState, weekDate, dateParts, fechaLarga, fechaCorta,
    simulateWeek, recalc, applyDraft, undoWeek, summaryOf, trauma,
    holdingsValue, totalValue, trade, num2, num0, money, pct, pctAbs
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = NC;
})(typeof globalThis !== 'undefined' ? globalThis : this);
