// GPS: el puntito azul de "aquí estoy" sobre la foto del rancho.
// La foto no trae coordenadas, así que se calibra una vez: te paras en un lugar que reconozcas
// y tocas ese punto en el mapa. Con 2 puntos separados también corrige el giro y la escala.
// La calibración se guarda en el teléfono y en la nube (ajustes/gps) para que sirva en todos.
// El GPS del teléfono funciona sin internet.
(function () {
  'use strict';
  const LS = 'cerco-gps';
  const R_LAT = 110574, R_LNG = 111320;

  function leerLocal() { try { return JSON.parse(localStorage.getItem(LS)) || null; } catch (e) { return null; } }
  function guardarLocal(c) { try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) {} }

  // metros (x al este, y al sur, como la foto) respecto al primer punto
  function aMetros(o, lat, lng) {
    return [(lng - o.lng) * Math.cos(o.lat * Math.PI / 180) * R_LNG, -(lat - o.lat) * R_LAT];
  }

  // Arma la conversión GPS -> pixeles de la foto a partir de los puntos calibrados.
  function armar(cal, MPP) {
    const pts = (cal && cal.pts) || [];
    if (!pts.length) return null;
    const o = pts[0];
    const ms = pts.map(p => aMetros(o, p.lat, p.lng));
    let lejos = 0;
    for (let i = 1; i < ms.length; i++) lejos = Math.max(lejos, Math.hypot(ms[i][0] - ms[0][0], ms[i][1] - ms[0][1]));
    // con un solo punto (o puntos muy juntos): foto con el norte arriba y la escala conocida
    let a = [1 / MPP, 0], b;
    const mx = ms.reduce((s, m) => s + m[0], 0) / ms.length, my = ms.reduce((s, m) => s + m[1], 0) / ms.length;
    const px = pts.reduce((s, p) => s + p.x, 0) / pts.length, py = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    if (lejos >= 120) {
      // ajuste de semejanza (giro + escala + traslado) por mínimos cuadrados, con números complejos
      let nr = 0, ni = 0, d = 0;
      ms.forEach((m, i) => {
        const ux = m[0] - mx, uy = m[1] - my, wx = pts[i].x - px, wy = pts[i].y - py;
        nr += wx * ux + wy * uy; ni += wy * ux - wx * uy; d += ux * ux + uy * uy;
      });
      const s = Math.hypot(nr / d, ni / d) * MPP;
      if (s > 0.6 && s < 1.6) a = [nr / d, ni / d];   // si la escala sale absurda, se queda con la conocida
    }
    b = [px - (a[0] * mx - a[1] * my), py - (a[1] * mx + a[0] * my)];
    return (lat, lng) => {
      const m = aMetros(o, lat, lng);
      return [a[0] * m[0] - a[1] * m[1] + b[0], a[1] * m[0] + a[0] * m[1] + b[1]];
    };
  }

  const CSS = `
.gps-btn[aria-pressed="true"]{background:#1A73E8!important;border-color:#fff!important}
.gps-btn.buscando{animation:gpsp 1.2s ease-in-out infinite}
@keyframes gpsp{50%{opacity:.45}}
.gps-btn svg{width:20px;height:20px;display:block;margin:auto}
.gps-panel{position:absolute;left:10px;right:56px;bottom:40px;max-width:380px;padding:12px 14px;border-radius:12px;
  background:rgba(10,16,13,.92);color:#F2F4EF;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4);z-index:6}
.gps-panel b{display:block;font-size:15px;margin-bottom:4px}
.gps-panel p{margin:0 0 8px}
.gps-panel .gps-sen{font-size:13px;color:#BFE0C8;margin-bottom:8px}
.gps-panel .gps-sen.mal{color:#FFB4A8}
.gps-panel .gps-acts{display:flex;flex-wrap:wrap;gap:6px}
.gps-panel button{font:600 14px system-ui,sans-serif;padding:9px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:inherit;cursor:pointer}
.gps-panel button.pri{background:#1A73E8;border-color:#1A73E8;color:#fff}
.gps-panel button:disabled{opacity:.5}
.gps-chip{position:absolute;left:50%;transform:translateX(-50%);bottom:40px;display:flex;align-items:center;gap:4px;padding:4px 4px 4px 12px;border-radius:99px;
  background:rgba(10,16,13,.88);color:#F2F4EF;font:600 13px system-ui,sans-serif;z-index:5;white-space:nowrap;max-width:calc(100% - 70px)}
.gps-chip span{overflow:hidden;text-overflow:ellipsis}
.gps-chip button{font:600 13px system-ui,sans-serif;padding:6px 10px;border-radius:99px;border:0;background:rgba(255,255,255,.12);color:inherit;cursor:pointer}
svg.gps-tocando{cursor:crosshair}
svg.f-marcando~.gps-chip{display:none}
`;
  const ICONO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8"/></svg>';

  function iniciar(api) {
    const {svg, vp, view, toSvg, focusAt, MPP, W, H, drag} = api;
    const wrap = svg.parentElement, ui = wrap.querySelector('.mapui');
    if (!ui || !navigator.geolocation) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const NS = 'http://www.w3.org/2000/svg';

    let cal = leerLocal(), conv = cal ? armar(cal, MPP) : null;
    let watch = null, ult = null, recientes = [], centrar = false, modo = null, panel = null, chip = null, wake = null;

    // dibujo: círculo de precisión (en metros reales) + puntito (tamaño fijo en pantalla)
    const g = document.createElementNS(NS, 'g'); g.setAttribute('pointer-events', 'none'); g.style.display = 'none';
    const halo = document.createElementNS(NS, 'circle'); halo.setAttribute('fill', 'rgba(26,115,232,.18)'); halo.setAttribute('stroke', 'rgba(26,115,232,.6)'); halo.setAttribute('stroke-width', '1'); halo.setAttribute('vector-effect', 'non-scaling-stroke');
    const pt = document.createElementNS(NS, 'g');
    pt.innerHTML = '<circle r="11" fill="rgba(26,115,232,.25)"/><circle r="7" fill="#1A73E8" stroke="#fff" stroke-width="2.5"/>';
    g.append(halo, pt); vp.appendChild(g);
    let K = 1;
    api.alEscalar(k => { K = k; pintarPunto(); });

    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'gps-btn'; btn.setAttribute('aria-label', 'Mi ubicación'); btn.title = 'Mi ubicación'; btn.innerHTML = ICONO;
    btn.setAttribute('aria-pressed', 'false');
    ui.insertBefore(btn, ui.firstChild);
    btn.onclick = () => {
      if (!conv) return abrirCalibrar();
      if (!watch) { encender(); centrar = true; }
      else if (ult && enMapa()) centrarEnMi();
      else pintarChip();
    };

    function pos() { return ult && conv ? (() => { const [x, y] = conv(ult.lat, ult.lng); return {x, y, acc: ult.acc}; })() : null; }
    function enMapa() { const p = pos(); return p && p.x > -40 && p.y > -40 && p.x < W + 40 && p.y < H + 40; }
    function centrarEnMi() { const p = pos(); if (p) focusAt(p.x, p.y, Math.max(view.s, 3)); }

    function pintarPunto() {
      const p = pos();
      if (!p) { g.style.display = 'none'; return; }
      g.style.display = '';
      halo.setAttribute('cx', p.x.toFixed(1)); halo.setAttribute('cy', p.y.toFixed(1)); halo.setAttribute('r', Math.max(2, p.acc / MPP).toFixed(1));
      pt.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${K.toFixed(4)})`);
    }

    async function pedirPantalla() {
      try { if ('wakeLock' in navigator && !wake && document.visibilityState === 'visible') { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) {}
    }
    document.addEventListener('visibilitychange', () => { if (watch && document.visibilityState === 'visible') pedirPantalla(); });

    function encender() {
      if (watch) return;
      btn.classList.add('buscando'); btn.setAttribute('aria-pressed', 'true');
      watch = navigator.geolocation.watchPosition(p => {
        ult = {lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, t: Date.now()};
        recientes.push(ult); if (recientes.length > 8) recientes.shift();
        btn.classList.remove('buscando');
        pintarPunto();
        if (centrar && conv && enMapa()) { centrar = false; centrarEnMi(); }
        if (panel && panel._sen) panel._sen();
        if (!modo) pintarChip();
      }, e => {
        btn.classList.remove('buscando');
        const t = e.code === 1 ? 'No hay permiso de ubicación. Actívalo en los permisos del navegador para esta página.' : 'No se pudo obtener la ubicación. Sal a cielo abierto y vuelve a intentar.';
        if (panel && panel._sen) panel._sen(t); else { apagar(); aviso(t); }
      }, {enableHighAccuracy: true, maximumAge: 2000, timeout: 30000});
      pedirPantalla();
    }
    function apagar() {
      if (watch != null) navigator.geolocation.clearWatch(watch);
      watch = null; ult = null; recientes = [];
      btn.classList.remove('buscando'); btn.setAttribute('aria-pressed', 'false');
      if (wake) { wake.release().catch(() => {}); wake = null; }
      g.style.display = 'none'; quitarChip();
    }
    function aviso(t) { if (window.Cerco && Cerco.aviso) Cerco.aviso(t); else alert(t); }

    function quitarChip() { if (chip) { chip.remove(); chip = null; } }
    function pintarChip() {
      if (!watch || modo) return quitarChip();
      if (!chip) { chip = document.createElement('div'); chip.className = 'gps-chip'; wrap.appendChild(chip); }
      const p = pos();
      const txt = !ult ? 'Buscando señal GPS…' : !enMapa() ? 'Estás fuera del mapa' : '📍 ±' + Math.round(ult.acc) + ' m';
      chip.replaceChildren();
      const s = document.createElement('span'); s.textContent = txt; chip.appendChild(s);
      const mk = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; chip.appendChild(b); };
      if (p && enMapa()) mk('Centrar', centrarEnMi);
      mk('Calibrar', abrirCalibrar);
      mk('Apagar', apagar);
    }

    // ---------- calibración ----------
    function cerrarPanel() { if (panel) { panel.remove(); panel = null; } modo = null; svg.classList.remove('gps-tocando'); const h = document.getElementById('hint'); if (h) h.hidden = true; pintarChip(); }
    function nuevoPanel(titulo) {
      if (panel) panel.remove();
      quitarChip();
      panel = document.createElement('div'); panel.className = 'gps-panel'; panel.setAttribute('role', 'dialog');
      const b = document.createElement('b'); b.textContent = titulo; panel.appendChild(b);
      wrap.appendChild(panel); return panel;
    }
    function boton(cont, t, f, pri) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (pri) b.className = 'pri'; b.onclick = f; cont.appendChild(b); return b; }
    function promedio() {
      const ok = recientes.filter(r => Date.now() - r.t < 20000);
      const usar = ok.length ? ok : (ult ? [ult] : []);
      if (!usar.length) return null;
      const w = usar.map(r => 1 / Math.max(1, r.acc * r.acc)), sw = w.reduce((a, b) => a + b, 0);
      return {lat: usar.reduce((s, r, i) => s + r.lat * w[i], 0) / sw, lng: usar.reduce((s, r, i) => s + r.lng * w[i], 0) / sw, acc: Math.min(...usar.map(r => r.acc))};
    }

    function abrirCalibrar() {
      encender(); modo = 'calibrar';
      const n = (cal && cal.pts && cal.pts.length) || 0;
      const p = nuevoPanel(n ? 'Calibrar el GPS (punto ' + (n + 1) + ')' : 'Calibrar el GPS');
      const t = document.createElement('p');
      t.textContent = n
        ? 'Para que quede más exacto, párate en otro lugar que reconozcas en la foto, de preferencia lejos del primero (más de 300 m).'
        : 'La foto del rancho no trae coordenadas. Párate en un lugar que reconozcas en la foto (la casa, un energizador, una esquina del cerco) y espera a que la señal esté buena.';
      p.appendChild(t);
      const sen = document.createElement('div'); sen.className = 'gps-sen'; p.appendChild(sen);
      const acts = document.createElement('div'); acts.className = 'gps-acts'; p.appendChild(acts);
      const listo = boton(acts, 'Ya estoy ahí', () => pedirToque(), true);
      if (n) boton(acts, 'Empezar de cero', () => { cal = null; conv = null; guardarLocal(null); try { localStorage.removeItem(LS); } catch (e) {} subir(); pintarPunto(); abrirCalibrar(); });
      boton(acts, n ? 'Terminar' : 'Cancelar', () => { cerrarPanel(); if (!conv) apagar(); });
      p._sen = err => {
        if (err) { sen.textContent = err; sen.className = 'gps-sen mal'; listo.disabled = true; return; }
        if (!ult) { sen.textContent = 'Buscando señal GPS…'; sen.className = 'gps-sen'; listo.disabled = true; return; }
        const a = Math.round(ult.acc), bueno = a <= 15;
        sen.textContent = 'Señal GPS: ±' + a + ' m' + (bueno ? ' (buena)' : a <= 30 ? ' (regular, espera un poco)' : ' (mala, sal a cielo abierto)');
        sen.className = 'gps-sen' + (bueno ? '' : ' mal'); listo.disabled = a > 50;
      };
      p._sen();
    }
    function pedirToque() {
      const fijo = promedio(); if (!fijo) return;
      modo = 'tocar';
      const p = nuevoPanel('Toca en el mapa dónde estás');
      const t = document.createElement('p'); t.textContent = 'Acerca el mapa con los dedos y toca el punto exacto donde estás parado.'; p.appendChild(t);
      const acts = document.createElement('div'); acts.className = 'gps-acts'; p.appendChild(acts);
      boton(acts, 'Cancelar', () => { cerrarPanel(); if (!conv) apagar(); });
      p._fijo = fijo;
      svg.classList.add('gps-tocando');
    }
    // el toque de calibración gana sobre los demás toques del mapa
    wrap.addEventListener('click', e => {
      if (modo !== 'tocar' || !svg.contains(e.target)) return;
      e.stopPropagation(); e.preventDefault();
      if (drag && drag.moved) return;
      const q = toSvg(e.clientX, e.clientY), x = (q.x - view.tx) / view.s, y = (q.y - view.ty) / view.s;
      const f = panel._fijo;
      const pts = ((cal && cal.pts) || []).concat([{lat: f.lat, lng: f.lng, x: +x.toFixed(1), y: +y.toFixed(1), acc: Math.round(f.acc)}]).slice(-4);
      cal = {pts, fecha: Date.now()}; conv = armar(cal, MPP);
      guardarLocal(cal); subir();
      svg.classList.remove('gps-tocando');
      pintarPunto();
      const n = pts.length;
      const p = nuevoPanel('¡Listo! GPS calibrado');
      const t = document.createElement('p');
      t.textContent = n === 1
        ? 'Ya se ve el puntito azul. Para que quede más exacto en todo el rancho, cuando andes lejos de aquí (más de 300 m) calibra un segundo punto.'
        : 'Calibrado con ' + n + ' puntos. El puntito azul debería caer bien en todo el rancho.';
      p.appendChild(t);
      const acts = document.createElement('div'); acts.className = 'gps-acts'; p.appendChild(acts);
      boton(acts, 'Terminar', cerrarPanel, true);
      boton(acts, 'Agregar otro punto', abrirCalibrar);
    }, true);

    // ---------- nube ----------
    async function db() { try { const u = window.claude && window.claude.use ? window.claude.use('db') : null; return u ? await u : null; } catch (e) { return null; } }
    async function subir() { const d = await db(); if (!d) return; try { await d.doc('ajustes/gps').set(cal || {pts: [], fecha: Date.now()}); } catch (e) {} }
    (async () => {
      const d = await db(); if (!d) return;
      try {
        const s = await d.doc('ajustes/gps').get(); if (!s.exists) { if (cal) subir(); return; }
        const r = s.data();
        if (r && (!cal || (r.fecha || 0) > (cal.fecha || 0))) { cal = r.pts && r.pts.length ? r : null; conv = cal ? armar(cal, MPP) : null; guardarLocal(cal); pintarPunto(); pintarChip(); }
        else if (cal && (r.fecha || 0) < (cal.fecha || 0)) subir();
      } catch (e) {}
    })();

    window.CercoGPS.pos = () => (watch && enMapa() ? pos() : null);
    window.CercoGPS.activo = () => !!watch;
  }

  window.CercoGPS = {iniciar, armar, pos: () => null, activo: () => false};
})();
