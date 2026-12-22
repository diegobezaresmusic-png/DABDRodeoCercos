// Potreros: la "cubeta de pintura". Lo comparten el editor y el mapa.
//
//   Un potrero se guarda como un punto (x, y) dentro de él, con número, nombre y tipo, en net.potreros.
//   Su forma NO se guarda: sale de los alambres cada vez, así que si mueves un alambre el potrero se ajusta solo.
//
//   Cómo se calcula: se dibujan los alambres (eléctricos, perímetro y cercas sin corriente) y las puertas
//   sobre una cuadrícula, y desde el punto se "echa pintura" hasta topar.
//   Si una punta de alambre queda a menos de 10 m de otro alambre, ese hueco se cierra solo ("paso abierto").
//   Si la pintura llega a la orilla de la foto, el potrero no está cerrado.
(() => {
  'use strict';
  const S = 1.5;            // cuadritos por unidad del mapa (~1.2 m por cuadrito)
  const GAP_M = 10;         // huecos de menos de esto se cierran solos
  const MIN_HA = 0.3;       // «Encontrar todos» ignora lo más chico (se puede agregar a mano)
  const LW = 2.2;           // grueso del alambre en la cuadrícula
  const TIPOS = [
    {id: 'potrero', nombre: 'Potrero'},
    {id: 'callejon', nombre: 'Callejón'},
    {id: 'corral', nombre: 'Corral'},
  ];
  const TIPO = Object.fromEntries(TIPOS.map(t => [t.id, t]));
  // colores de relleno: distintos entre vecinos por número; callejón y corral con su propio tono
  const PAL = [[255, 196, 0], [0, 200, 255], [120, 230, 60], [255, 90, 160], [170, 120, 255], [255, 140, 40], [60, 230, 190], [240, 240, 90], [90, 160, 255], [255, 110, 90]];
  const colorDe = p => p.tipo === 'callejon' ? [215, 215, 215] : p.tipo === 'corral' ? [205, 150, 95] : PAL[((p.n || 1) - 1) % PAL.length];

  /* ---------- geometría ---------- */
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function project(q, pts) {
    let best = {d: Infinity, x: pts[0][0], y: pts[0][1], i: 0};
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2));
      const x = a[0] + t * dx, y = a[1] + t * dy, d = Math.hypot(q[0] - x, q[1] - y);
      if (d < best.d) best = {d, x, y, i};
    }
    return best;
  }
  function pointAt(pts, s) {
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], l = dist(a, b);
      if (acc + l >= s && l > 0) { const t = (s - acc) / l; return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; }
      acc += l;
    }
    return pts[pts.length - 1].slice();
  }

  /* ---------- qué cierra un potrero ---------- */
  function barreras(net) {
    const W = Object.fromEntries(net.wires.map(w => [w.id, w]));
    const lineas = [], fijas = [];   // fijas = alambres (de ahí salen los huecos)
    net.wires.forEach(w => {
      if (w.kind === 'cable' && !w.egate) return;   // el cable puente brinca la puerta: no cierra nada
      lineas.push(w.pts);
      if (w.kind !== 'cable') fijas.push(w);
    });
    net.parts.forEach(q => {   // puerta azul: de un alambre a otro
      if (q.type !== 'gate' || !q.a || !q.b || !W[q.a.on] || !W[q.b.on]) return;
      lineas.push([pointAt(W[q.a.on].pts, q.a.s), pointAt(W[q.b.on].pts, q.b.s)]);
    });
    // huecos chicos: la punta de un alambre cerca de otro alambre (o de otra punta)
    const lim = GAP_M / net.mpp, pasos = [];
    fijas.forEach(w => [0, w.pts.length - 1].forEach(k => {
      const e = w.pts[k]; let best = null;
      lineas.forEach(p => {
        if (p === w.pts) {   // el mismo alambre: solo cuenta si se cierra sobre sí mismo
          const o = w.pts[k === 0 ? w.pts.length - 1 : 0]; if (w.pts.length < 3) return;
          const d = dist(e, o); if (!best || d < best.d) best = {d, x: o[0], y: o[1]};
          return;
        }
        const q = project(e, p); if (!best || q.d < best.d) best = q;
      });
      if (best && best.d <= lim) pasos.push({a: e.slice(), b: [best.x, best.y], d: best.d, abierto: best.d > 1.5});
    }));
    pasos.forEach(g => lineas.push([g.a, g.b]));
    return {lineas, pasos: pasos.filter(g => g.abierto)};
  }

  /* ---------- la cubeta ---------- */
  let cache = null;
  function firma(net) {
    return JSON.stringify([net.size, net.mpp, net.wires.map(w => [w.kind, w.egate ? 1 : 0, w.pts]), net.parts.filter(q => q.type === 'gate').map(q => [q.a, q.b])]);
  }
  function calcular(net) {
    const f = firma(net);
    if (cache && cache.firma === f) return cache;
    const [Wd, Hd] = net.size, PW = Math.ceil(Wd * S), PH = Math.ceil(Hd * S), N = PW * PH;
    const {lineas, pasos} = barreras(net);
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
    const cx = cv.getContext('2d', {willReadFrequently: true});
    cx.lineWidth = LW; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.strokeStyle = '#000';
    lineas.forEach(p => { if (p.length < 2) return; cx.beginPath(); cx.moveTo(p[0][0] * S, p[0][1] * S); for (let i = 1; i < p.length; i++) cx.lineTo(p[i][0] * S, p[i][1] * S); cx.stroke(); });
    const px = cx.getImageData(0, 0, PW, PH).data;
    const lab = new Int32Array(N);   // -1 alambre, 0 sin ver, 1.. potrero
    for (let i = 0; i < N; i++) if (px[i * 4 + 3] >= 64) lab[i] = -1;
    // rellenar cada área (4 vecinos)
    const comps = [null], pila = new Int32Array(N);
    for (let s0 = 0; s0 < N; s0++) {
      if (lab[s0] !== 0) continue;
      const id = comps.length; let top = 0, area = 0, orilla = false, sx = 0, sy = 0, bordes = 0;
      pila[top++] = s0; lab[s0] = id;
      while (top) {
        const i = pila[--top], x = i % PW, y = (i / PW) | 0; area++; sx += x; sy += y;
        if (x === 0 || y === 0 || x === PW - 1 || y === PH - 1) orilla = true;
        if (x > 0) { const j = i - 1; if (lab[j] === 0) { lab[j] = id; pila[top++] = j; } else if (lab[j] === -1) bordes++; }
        if (x < PW - 1) { const j = i + 1; if (lab[j] === 0) { lab[j] = id; pila[top++] = j; } else if (lab[j] === -1) bordes++; }
        if (y > 0) { const j = i - PW; if (lab[j] === 0) { lab[j] = id; pila[top++] = j; } else if (lab[j] === -1) bordes++; }
        if (y < PH - 1) { const j = i + PW; if (lab[j] === 0) { lab[j] = id; pila[top++] = j; } else if (lab[j] === -1) bordes++; }
      }
      comps.push({id, area, orilla, cx: sx / area, cy: sy / area, bordes});
    }
    // distancia a la orilla (chaflán 3-4): para poner la etiqueta en lo más ancho del potrero
    const dt = new Uint16Array(N), INF = 65000;
    for (let i = 0; i < N; i++) dt[i] = lab[i] > 0 ? INF : 0;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x; if (!dt[i]) continue;
      let v = dt[i];
      if (x === 0 || y === 0 || x === PW - 1 || y === PH - 1) v = 3;
      else { v = Math.min(v, dt[i - 1] + 3, dt[i - PW] + 3, dt[i - PW - 1] + 4, dt[i - PW + 1] + 4); }
      dt[i] = v;
    }
    for (let y = PH - 1; y >= 0; y--) for (let x = PW - 1; x >= 0; x--) {
      const i = y * PW + x; if (!dt[i]) continue;
      if (x > 0 && y > 0 && x < PW - 1 && y < PH - 1) dt[i] = Math.min(dt[i], dt[i + 1] + 3, dt[i + PW] + 3, dt[i + PW + 1] + 4, dt[i + PW - 1] + 4);
      const c = comps[lab[i]]; if (!c.r || dt[i] > c.r) { c.r = dt[i]; c.px = x; c.py = y; }
    }
    const k = net.mpp * net.mpp / (S * S) / 10000;   // hectáreas por cuadrito
    comps.forEach(c => {
      if (!c) return;
      c.ha = (c.area + c.bordes * LW / 2) * k;
      c.x = (c.px + 0.5) / S; c.y = (c.py + 0.5) / S;             // punto para la etiqueta (unidades del mapa)
      const ancho = 2 * c.r / 3;                                    // ancho máximo, en cuadritos
      c.largoAncho = c.area / Math.max(1, ancho * ancho);           // muy alargado = callejón
    });
    cache = {firma: f, S, PW, PH, lab, comps, pasos, img: null, imgKey: ''};
    return cache;
  }
  // qué área hay en un punto del mapa (busca alrededor si cae justo en un alambre)
  function areaEn(calc, x, y) {
    const cx0 = Math.floor(x * calc.S), cy0 = Math.floor(y * calc.S);
    for (let r = 0; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const px = cx0 + dx, py = cy0 + dy;
      if (px < 0 || py < 0 || px >= calc.PW || py >= calc.PH) continue;
      const v = calc.lab[py * calc.PW + px]; if (v > 0) return calc.comps[v];
    }
    return null;
  }
  // cada potrero guardado con su área de hoy
  function estado(net, calc) {
    calc = calc || calcular(net);
    const lista = (net.potreros || []).map(p => { const c = areaEn(calc, p.x, p.y); return {p, c, abierto: !c || c.orilla}; });
    const porArea = new Map();
    lista.forEach(e => { if (e.c && !e.abierto) { const o = porArea.get(e.c.id); if (o) e.juntoCon = o.p; else porArea.set(e.c.id, e); } });
    return lista;
  }
  // áreas cerradas que todavía no son potrero (para «Encontrar todos»), en orden de lectura
  function sinRegistrar(net, calc) {
    calc = calc || calcular(net);
    const usadas = new Set(estado(net, calc).filter(e => e.c).map(e => e.c.id));
    const k = calc.S * 120;   // franjas de ~120 unidades del mapa
    return calc.comps.filter(c => c && !c.orilla && c.ha >= MIN_HA && !usadas.has(c.id))
      .sort((a, b) => (Math.floor(a.py / k) - Math.floor(b.py / k)) || (a.px - b.px));
  }
  const tipoSugerido = c => c.largoAncho > 7 ? 'callejon' : 'potrero';
  // el número libre más chico (si existen 1, 2, 5, 7 y 9, da el 3); «sin» = potrero que se está editando
  const siguienteN = (net, sin) => { const u = new Set((net.potreros || []).filter(p => p.id !== sin).map(p => p.n)); let n = 1; while (u.has(n)) n++; return n; };
  const numeroLibre = (net, n, sin) => Number.isInteger(n) && n >= 1 && !(net.potreros || []).some(p => p.n === n && p.id !== sin);
  // lo que va en la etiqueta: arriba «número - nombre» (o solo el número), abajo las hectáreas
  const titulo = p => p.nombre ? p.n + ' - ' + p.nombre : String(p.n);

  // imagen del relleno (PNG del tamaño de la cuadrícula), para ponerla encima de la foto
  function imagen(net, calc, opts) {
    opts = opts || {};
    const est = estado(net, calc), key = calc.firma + JSON.stringify(net.potreros || []) + '|' + (opts.sel || '') + '|' + (opts.alpha || '') + '|' + (opts.solo ? [...opts.solo].join(',') : '');
    if (calc.img && calc.imgKey === key) return calc.img;
    const col = new Map();
    est.forEach(e => { if (opts.solo && !opts.solo.has(e.p.id)) return; if (e.c && !e.abierto && !col.has(e.c.id)) col.set(e.c.id, {rgb: colorDe(e.p), sel: e.p.id === opts.sel}); });
    const cv = document.createElement('canvas'); cv.width = calc.PW; cv.height = calc.PH;
    const cx = cv.getContext('2d'), im = cx.createImageData(calc.PW, calc.PH), d = im.data, lab = calc.lab, PW = calc.PW;
    const A = opts.alpha || 70;
    for (let i = 0; i < lab.length; i++) {
      const c = lab[i] > 0 ? col.get(lab[i]) : null; if (!c) continue;
      const x = i % PW, edge = (x > 0 && lab[i - 1] !== lab[i]) || (x < PW - 1 && lab[i + 1] !== lab[i]) || (i >= PW && lab[i - PW] !== lab[i]) || (i + PW < lab.length && lab[i + PW] !== lab[i]);
      const o = i * 4; d[o] = c.rgb[0]; d[o + 1] = c.rgb[1]; d[o + 2] = c.rgb[2];
      d[o + 3] = edge ? 235 : c.sel ? Math.min(255, A * 2.2) : A;
    }
    cx.putImageData(im, 0, 0);
    calc.img = cv.toDataURL('image/png'); calc.imgKey = key;
    return calc.img;
  }

  /* ---------- paso 2: qué alimenta a cada potrero ----------
     NET es la red del mapa (RED_MAPA.convertir): cada tramo de alambre sabe de quién recibe corriente (parent)
     y qué switch lo corta (sw). Aquí se ve qué tramos tocan la orilla de cada potrero, y de cada uno se sube
     de padre en padre hasta el energizador: ese es el camino por donde le llega la corriente. */
  function alimentacion(net, calc, NET) {
    const L = NET.lines, key = calc.firma + '|' + Object.keys(L).map(k => k + ':' + L[k].parent + ':' + (L[k].sw || '')).join(',') + '|' + NET.abiertos.join(',');
    if (calc.ali && calc.aliKey === key) return calc.ali;
    const S = calc.S, PW = calc.PW, PH = calc.PH, lab = calc.lab, mpp = net.mpp, EN = {};
    NET.energizers.forEach(e => { EN[e.id] = e; });
    const lado = (x, y, nx, ny) => {   // qué área hay justo a un lado del alambre
      for (const d of [2.5, 3.5, 5, 6.5]) {
        const px = Math.floor(x * S + nx * d), py = Math.floor(y * S + ny * d);
        if (px < 0 || py < 0 || px >= PW || py >= PH) return 0;
        const v = lab[py * PW + px]; if (v > 0) return v;
      }
      return 0;
    };
    const borde = {};   // área -> Map(tramo -> largo en unidades del mapa)
    const muestrear = (pts, id) => {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-6) continue;
        const nx = -dy / l, ny = dx / l, n = Math.max(1, Math.round(l / 1.5)), paso = l / n;
        for (let k = 0; k < n; k++) {
          const t = (k + .5) / n, x = a[0] + dx * t, y = a[1] + dy * t, vistos = new Set();
          for (const sg of [1, -1]) {
            const c = lado(x, y, nx * sg, ny * sg); if (!c || vistos.has(c)) continue; vistos.add(c);
            const m = borde[c] || (borde[c] = new Map()); m.set(id, (m.get(id) || 0) + paso);
          }
        }
      }
    };
    Object.keys(L).forEach(id => { const p = L[id].pts; if (p && p.length > 1) muestrear(p, id); });
    (NET.barb || []).forEach((b, i) => muestrear(b.pts, '~barb' + i));
    const cadenas = {};
    const subir = id => {   // del tramo hasta el energizador: tramos y switches del camino
      if (cadenas[id]) return cadenas[id];
      const ids = [], sws = []; let cur = id, en = null, g = 0;
      while (cur && g++ < 600) {
        const ln = L[cur]; if (!ln) { if (EN[cur]) en = cur; break; }
        if (ln.sw) sws.push(ln.sw); if (cur !== id) ids.push(cur); cur = ln.parent;
      }
      return (cadenas[id] = {en, ids, sws: sws.reverse()});
    };
    const res = {};
    Object.keys(borde).forEach(c => {
      const r = {lineas: [], vivoM: 0, muertoM: 0, barbM: 0, en: [], camino: [], sws: [], abiertos: []};
      const camino = new Set(), prof = new Map();   // switch -> {energizador, qué tan lejos está de él}
      [...borde[c]].forEach(([id, u]) => {
        const m = u * mpp; if (m < 4) return;   // menos de 4 m: solo toca una esquina
        if (id.startsWith('~barb')) { r.barbM += m; return; }
        const ch = subir(id); r.lineas.push({id, m, en: ch.en});
        if (!ch.en) { r.muertoM += m; return; }
        r.vivoM += m; if (!r.en.includes(ch.en)) r.en.push(ch.en);
        ch.ids.forEach(x => camino.add(x));
        ch.sws.forEach((sw, d) => { const o = prof.get(sw); if (!o || d < o.d) prof.set(sw, {en: ch.en, d}); });
      });
      r.lineas.forEach(l => camino.delete(l.id));
      // switches por circuito, del más cercano al energizador al más lejano
      r.porEn = {}; r.en.forEach(en => { r.porEn[en] = [...prof].filter(([, o]) => o.en === en).sort((a, b) => a[1].d - b[1].d).map(([sw]) => sw); });
      r.sws = r.en.flatMap(en => r.porEn[en]);
      r.camino = [...camino];
      r.caminoM = r.camino.reduce((s, id) => s + (L[id].m || 0), 0);
      r.abiertos = r.sws.filter(sw => NET.abiertos.includes(sw));
      res[c] = r;
    });
    calc.ali = res; calc.aliKey = key;
    return res;
  }
  const fmtHa = ha => ha >= 10 ? ha.toFixed(1) + ' ha' : ha >= 1 ? ha.toFixed(1) + ' ha' : ha.toFixed(2) + ' ha';

  window.Potreros = {S, GAP_M, MIN_HA, TIPOS, TIPO, colorDe, calcular, areaEn, estado, sinRegistrar, tipoSugerido, siguienteN, numeroLibre, titulo, imagen, fmtHa, alimentacion};
})();
