// Fallas sobre el mapa. Lo usa la misma página del mapa (template2.html) en dos modos:
//   /fallas/  -> reportar, ver qué se queda sin corriente, marcar como reparada
//   /mapa/    -> solo muestra los pines de las fallas pendientes y un acceso a la sección de Fallas
// Los datos salen de /fallas.js (window.Fallas).
window.FALLAS_MAPA = function (api) {
  'use strict';
  const F = window.Fallas; if (!F) return;
  const {L, ALL, EN, el, NS, ptsStr, fmtM, fmtKm, along, fullPts, toSvg, view, svg, $} = api;
  const FALLAS = api.MODO === 'fallas';

  /* ---------- estilos ---------- */
  const css = document.createElement('style');
  css.textContent = `
.f-card h2{display:flex;align-items:center;justify-content:space-between;gap:8px}
.f-cuenta{font:600 12px/1 var(--f-data);padding:4px 8px;border-radius:99px;background:var(--red);color:#fff;letter-spacing:0}
.f-cuenta.cero{background:var(--ok)}
.f-resumen{margin:0 0 10px;display:grid;gap:4px;font-size:13.5px}
.f-resumen .r{display:flex;gap:8px;align-items:center}
.f-resumen i{flex:none;width:10px;height:10px;border-radius:50%}
.f-big{width:100%;min-height:50px;border:0;border-radius:12px;background:#D3261E;color:#fff;font:700 17px var(--f-body);cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 6px 16px rgba(211,38,30,.25)}
.f-big svg{width:22px;height:22px}
.f-big[aria-pressed="true"]{background:var(--chip);color:var(--fg);box-shadow:none}
.f-big.ok{background:var(--ok);box-shadow:0 6px 16px rgba(47,138,78,.25)}
.f-big.sec{background:var(--chip);color:var(--fg);box-shadow:none;border:1px solid var(--rule)}
.f-big:focus-visible,.f-tab:focus-visible,.f-tipo:focus-visible,.f-x:focus-visible,.f-row:focus-visible,.f-link:focus-visible{outline:3px solid var(--amber);outline-offset:2px}
.f-sync{margin:8px 0 0;color:var(--muted);font-size:12.5px}
.f-sync.alerta{color:var(--amber-ink)}
.f-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:12px 0 4px;padding:3px;border-radius:10px;background:var(--chip)}
.f-tab{border:0;border-radius:8px;padding:8px 6px;background:none;color:var(--muted);font:600 13.5px var(--f-body);cursor:pointer}
.f-tab[aria-selected="true"]{background:var(--panel);color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.15)}
.f-list{list-style:none;margin:0;padding:0;display:grid}
.f-row{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;width:100%;padding:10px 4px;border:0;border-top:1px solid var(--rule);background:none;color:inherit;text-align:left;font:inherit;cursor:pointer}
.f-list li:first-child .f-row{border-top:0}
.f-row:hover,.f-row.hl{background:color-mix(in srgb,var(--amber) 10%,transparent)}
.f-ico{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;color:#fff}
.f-ico svg{width:22px;height:22px}
.f-ico.corte,.f-ico.energizador{background:#D3261E}.f-ico.descarga{background:#E79A00;color:#1d1300}.f-ico.fisico{background:#2E6BE6}.f-ico.reparada{background:#6B746E}
.f-row b{display:block;font-size:14.5px;line-height:1.2}
.f-row small{display:block;color:var(--muted);font-size:12.5px;line-height:1.3;margin-top:2px}
.f-row .f-mini{color:var(--muted);font:500 12px var(--f-data);white-space:nowrap}
.f-vacio{margin:10px 0 4px;color:var(--muted);font-size:13.5px}
.f-link{display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;border-radius:10px;background:var(--chip);color:var(--fg);border:1px solid var(--rule);font:600 15px var(--f-body);text-decoration:none;margin-top:10px}
.f-check{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:13px;color:var(--muted)}
.f-mapbtn{position:absolute;top:10px;right:10px;display:flex;align-items:center;gap:7px;padding:10px 15px;border-radius:99px;border:1px solid rgba(255,255,255,.25);background:#D3261E;color:#fff;font:700 14.5px/1 var(--f-body);cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}
.f-mapbtn svg{width:17px;height:17px}
.f-mapbtn[aria-pressed="true"]{background:#fff;color:#B01F18}
#map.f-marcando{cursor:crosshair}
.f-modo .hint{max-width:calc(100% - 130px)}
.f-pin{cursor:pointer}
.f-punto{pointer-events:none;opacity:.55}
#g-med.lejos .f-etq{display:none}
#g-med.lejos .f-pin.hl .f-etq{display:inline}
.f-anillo{transform-box:fill-box;transform-origin:center;animation:f-late 1.3s ease-out infinite}
@keyframes f-late{0%{transform:scale(.6);opacity:1}100%{transform:scale(2.2);opacity:0}}
@media (prefers-reduced-motion:reduce){.f-anillo{animation:none}}
#g-fallas:has(.f-pin.hl) .f-pin:not(.hl),#g-med:has(.f-pin.hl) .f-pin:not(.hl){opacity:.4}
.wire.baja.on{stroke:#FFD36A}
.flow.baja{stroke:#FF8A00;stroke-dasharray:1.5 6;animation-duration:2.4s}
/* hoja (formulario abajo en celular, a la derecha en pantalla grande) */
.f-hoja{position:fixed;z-index:60;left:0;right:0;bottom:0;max-height:min(88dvh,720px);overflow:auto;overscroll-behavior:contain;
  padding:18px max(16px,env(safe-area-inset-right)) calc(18px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));
  background:var(--panel);color:var(--fg);border-radius:20px 20px 0 0;border:1px solid var(--rule);box-shadow:0 -12px 40px rgba(0,0,0,.35);animation:f-sube .2s ease-out}
@media (min-width:901px){.f-hoja{left:auto;right:20px;bottom:20px;width:400px;border-radius:18px}}
@media (max-width:900px){.f-hoja{max-height:60dvh}}
@keyframes f-sube{from{transform:translateY(24px);opacity:0}}
.f-hoja h3{margin:0 40px 2px 0;font:700 22px/1.15 var(--f-display);letter-spacing:.02em;display:flex;align-items:center;gap:10px}
.f-hoja h3 .f-ico{width:34px;height:34px}
.f-cerca{margin:0 0 12px;color:var(--muted);font-size:13.5px}
.f-gps{display:block;width:100%;margin:0 0 4px;padding:10px 12px;border-radius:10px;border:1px solid #1A73E8;background:rgba(26,115,232,.12);color:inherit;font:600 14px system-ui,sans-serif;cursor:pointer}
.f-nota-gps{margin:0 0 12px;color:var(--muted);font-size:12.5px}
.f-cerca.alerta{color:var(--amber-ink)}
.f-x{position:absolute;top:10px;right:10px;width:40px;height:40px;border:0;border-radius:12px;background:none;color:var(--muted);cursor:pointer;display:grid;place-items:center}
.f-x svg{width:18px;height:18px}
.f-lbl{display:block;margin:14px 0 6px;font:600 11.5px var(--f-display);letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.f-tipos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.f-tipo{display:grid;justify-items:center;gap:6px;padding:10px 4px;min-height:82px;border-radius:12px;border:1.5px solid var(--rule);background:var(--bg);color:var(--fg);font:600 12.5px/1.2 var(--f-body);cursor:pointer;text-align:center}
.f-tipo svg{width:28px;height:28px}
.f-tipo[aria-pressed="true"]{border-color:#D3261E;background:color-mix(in srgb,#D3261E 12%,var(--bg));box-shadow:inset 0 0 0 1px #D3261E}
.f-hoja input[type=text],.f-hoja input[type=number],.f-hoja textarea{width:100%;font:16px/1.35 var(--f-body);color:var(--fg);background:var(--bg);border:1px solid var(--rule);border-radius:10px;padding:10px 12px}
.f-hoja textarea{resize:vertical;min-height:70px}
.f-hoja input:focus-visible,.f-hoja textarea:focus-visible{outline:2px solid var(--amber);outline-offset:1px}
.f-foto{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.f-foto img{width:84px;height:84px;object-fit:cover;border-radius:10px;border:1px solid var(--rule)}
.f-foto .f-big{width:auto;min-height:44px;padding:0 16px;font-size:15px}
.f-acc{display:grid;gap:8px;margin-top:18px}
.f-msg{min-height:1.2em;margin:8px 0 0;color:var(--red);font-size:13.5px}
.f-tip{margin:10px 0 0;color:var(--muted);font-size:12.5px}
.f-dato{margin:0 0 4px;font-size:14.5px}
.f-dato span{color:var(--muted)}
.f-nota{margin:6px 0 0;padding:10px 12px;border-radius:10px;background:var(--bg);white-space:pre-wrap;overflow-wrap:anywhere;font-size:14.5px}
.f-impacto{margin:0 0 12px;padding:10px 12px;border-radius:10px;font-size:14.5px;font-weight:600}
.f-impacto.corte,.f-impacto.energizador{background:color-mix(in srgb,#D3261E 14%,transparent);color:var(--red)}
.f-impacto.descarga{background:color-mix(in srgb,#E79A00 16%,transparent);color:var(--amber-ink)}
.f-impacto.fisico,.f-impacto.reparada{background:var(--chip);color:var(--muted)}
.f-img{display:block;width:100%;max-height:340px;object-fit:contain;margin-top:8px;border-radius:12px;background:var(--bg)}
.f-cargafoto{margin-top:8px;color:var(--muted);font-size:13px}
.f-sep{margin:14px 0 0;padding-top:12px;border-top:1px solid var(--rule)}
.f-borrar{border:0;background:none;color:var(--red);font:600 14px var(--f-body);text-decoration:underline;text-underline-offset:2px;cursor:pointer;padding:8px 0}
.f-confirma{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:14px}
/* plan por etapas */
.f-tabs.tres{grid-template-columns:1fr 1fr 1fr}
.f-sub{display:flex;gap:6px;margin:8px 0 4px}
.f-sub button{flex:1;border:1px solid var(--rule);border-radius:99px;padding:6px 8px;background:none;color:var(--muted);font:600 13px var(--f-body);cursor:pointer}
.f-sub button[aria-pressed="true"]{background:var(--fg);color:var(--panel);border-color:var(--fg)}
.f-acciones{position:absolute;top:10px;right:10px;display:flex;gap:8px;z-index:4}
.f-ac{width:48px;height:48px;border-radius:50%;border:2px solid #fff;display:grid;place-items:center;color:#fff;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.35)}
.f-ac svg{width:24px;height:24px}
.f-ac.falla{background:#D3261E}.f-ac.med{background:#E86A10}
.f-ac[aria-pressed="true"]{background:#fff;color:#111;border-color:#111}
.f-ac:focus-visible{outline:3px solid var(--amber);outline-offset:2px}
.f-modo .hint{max-width:calc(100% - 140px)}
.f-big.med{background:#E86A10;box-shadow:0 6px 16px rgba(232,106,16,.25)}
.f-big.med[aria-pressed="true"]{background:var(--chip);color:var(--fg);box-shadow:none}
.f-mapbtn.med{background:#E86A10}
.f-mapbtn.med[aria-pressed="true"]{background:#fff;color:#B4500A}
.f-ico.med{background:#E86A10}
.f-dos{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.f-dos[hidden],.f-lbl[hidden],.f-tip[hidden]{display:none}
.f-dos label{display:block;font:600 12.5px var(--f-body);color:var(--muted)}
.f-dos input{margin-top:4px}
.f-dirs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.f-dir{display:flex;align-items:center;gap:8px;padding:10px;border-radius:12px;border:1.5px solid var(--rule);background:var(--bg);color:var(--fg);font:600 13.5px/1.2 var(--f-body);cursor:pointer;text-align:left}
.f-dir svg{flex:none;width:30px;height:30px}
.f-dir[aria-pressed="true"]{border-color:#E86A10;box-shadow:inset 0 0 0 1px #E86A10;background:color-mix(in srgb,#E86A10 12%,var(--bg))}
.f-dir.ninguna{grid-column:1/-1;justify-content:center;font-weight:500;color:var(--muted)}
.f-hoja input[type=text]+.f-lbl{margin-top:14px}
.f-intro{margin:10px 0 8px;color:var(--muted);font-size:13.5px;line-height:1.4}
.f-etapa{display:flex;align-items:center;gap:4px;border-top:1px solid var(--rule)}
.f-list li:first-child .f-etapa{border-top:0}
.f-etapa .f-row{border-top:0;flex:1;min-width:0}
.f-num{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font:800 15px var(--f-data);color:#fff;background:#6B746E}
.f-num.hecha{background:var(--ok)}.f-num.lista{background:#2E6BE6}.f-num.falta{background:#E79A00;color:#1d1300}
.f-mv{flex:none;width:32px;height:32px;border:0;border-radius:9px;background:var(--chip);color:var(--fg);cursor:pointer;font:700 15px var(--f-body);display:grid;place-items:center}
.f-mv:disabled{opacity:.35;cursor:default}
.f-mv:focus-visible,.f-sw:focus-visible{outline:3px solid var(--amber);outline-offset:2px}
.f-add{display:flex;gap:8px;margin-top:12px}
.f-add select{flex:1;min-width:0;font:15px var(--f-body);color:var(--fg);background:var(--bg);border:1px solid var(--rule);border-radius:10px;padding:9px 10px}
.f-add .f-big{width:auto;min-height:44px;padding:0 16px;font-size:15px}
.f-sws{display:flex;flex-wrap:wrap;gap:6px}
.f-sw{display:inline-flex;gap:6px;align-items:baseline;border:0;border-radius:8px;padding:6px 10px;background:#FFD23F;color:#111;font:800 14px var(--f-body);text-decoration:underline;text-underline-offset:2px;cursor:pointer;text-align:left}
.f-sw small{font-weight:600;text-decoration:none;font-size:12px}
.f-sw.cerrar{background:var(--chip);color:var(--fg)}
.f-impacto.lista{background:color-mix(in srgb,var(--ok) 16%,transparent);color:var(--ok)}
.f-txt{margin:0 0 6px;font-size:14px;line-height:1.4}
.f-grupo{margin:0 0 8px;padding:9px 11px;border-radius:10px;background:var(--bg);font-size:13.5px;line-height:1.4}
.f-grupo button{border:0;background:none;color:var(--amber-ink);font:700 13.5px var(--f-body);text-decoration:underline;cursor:pointer;padding:0}`;
  document.head.appendChild(css);

  /* ---------- utilidades ---------- */
  const h = (tag, cls, texto) => { const n = document.createElement(tag); if (cls) n.className = cls; if (texto != null) n.textContent = texto; return n; };
  const ICONO_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const ICONO_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><path d="M12 7v4M12 13.5v.01"/></svg>';
  const ICONO_FOTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  const COLOR = {corte: '#D3261E', energizador: '#D3261E', descarga: '#E79A00', fisico: '#2E6BE6', reparada: '#6B746E'};
  const claseDe = f => f.estado === 'reparada' ? 'reparada' : F.tipoDe(f).efecto;
  const cuando = iso => {
    if (!iso) return '';
    const d = new Date(iso), min = Math.round((Date.now() - d) / 60000);
    if (min < 1) return 'hace un momento';
    if (min < 60) return 'hace ' + min + ' min';
    if (min < 60 * 24) return 'hace ' + Math.round(min / 60) + ' h';
    return d.toLocaleDateString('es-MX', {day: 'numeric', month: 'short'}) + ', ' + d.toLocaleTimeString('es-MX', {hour: 'numeric', minute: '2-digit'});
  };
  const CIRC = api.CIRC_NAME;

  /* ---------- dónde cae cada falla ---------- */
  // La línea con corriente más cercana al punto (las de alambre de púas no llevan corriente).
  function lineaCerca(x, y, radio) {
    let mejor = null;
    ALL.forEach(k => {
      const ln = L[k], cable = ln.via === 'br';   // cable sobre puerta: se toca en todo su largo, y cortarlo corta lo que alimenta
      const r = along(cable ? [ln.pa].concat(ln.pts) : fullPts(ln), x, y);
      if (r.dist <= radio && (!mejor || r.dist < mejor.dist)) mejor = {k, dist: r.dist, d: cable ? 0 : r.d, pt: r.pt};
    });
    return mejor;
  }
  const energizadorCerca = (x, y) => EN.reduce((m, e) => { const d = Math.hypot(e.pos[0] - x, e.pos[1] - y); return !m || d < m.d ? {id: e.id, d, e} : m; }, null);
  // Efecto de una falla en la red, calculado con la geometría (así sigue funcionando aunque el cerco se edite).
  function efectoDe(f, ef) {
    const t = F.tipoDe(f);
    if (t.efecto === 'energizador') { const e = f.en && EN.find(x => x.id === f.en) || (energizadorCerca(f.x, f.y) || {}).e; if (e) ef.enOff.add(e.id); return; }
    if (t.efecto === 'fisico') return;
    const ln = lineaCerca(f.x, f.y, 12); if (!ln) return;
    if (t.efecto === 'corte') { const prev = ef.cortes.get(ln.k); ef.cortes.set(ln.k, prev == null ? ln.d : Math.min(prev, ln.d)); }
    else ef.baja.add(L[ln.k].circuit);
  }
  const vacio = () => ({cortes: new Map(), enOff: new Set(), baja: new Set()});
  function efectos(lista) { const ef = vacio(); lista.forEach(f => efectoDe(f, ef)); ef.enOff.forEach(id => ef.baja.delete(id)); return ef; }   // circuito apagado: ya no "baja"
  // Qué provoca una sola falla, en palabras.
  function impacto(f) {
    if (f.estado === 'reparada') return {cls: 'reparada', txt: 'Reparada: ya no afecta la corriente.'};
    const t = F.tipoDe(f);
    if (t.efecto === 'fisico') return {cls: 'fisico', txt: 'Daño físico: no corta la corriente.'};
    const ef = efectos([f]);
    if (t.efecto === 'descarga') {
      const c = [...ef.baja][0];
      return {cls: 'descarga', txt: c ? 'Baja la corriente de todo el ' + (CIRC[c] || 'circuito') + '.' : 'Baja la corriente del circuito.'};
    }
    const m = api.medir(vacio()) - api.medir(ef);
    if (t.efecto === 'energizador') return {cls: 'energizador', txt: 'Deja sin corriente ' + fmtKm(m) + ' de cerca.'};
    if (m > 5) return {cls: 'corte', txt: 'Deja sin corriente ' + fmtM(m) + ' de cerca.'};
    const ln = lineaCerca(f.x, f.y, 12);
    if (ln && !api.vivas(vacio()).has(ln.k)) return {cls: 'fisico', txt: 'Este tramo ya estaba sin corriente: no está conectado o tiene un switch abierto.'};
    return {cls: 'corte', txt: 'Sin corriente en este punto.'};
  }

  /* ---------- estado ---------- */
  let todas = [], meds = [], est = F.estado(), filtro = 'pendientes', marcando = false, midiendo = false, borrM = null, borrador = null, hoja = null, sel = null, mostrarPines = FALLAS;
  const pend = () => todas.filter(f => f.estado !== 'reparada');
  const orden = (a, b) => (F.URGENCIA[F.tipoDe(a).efecto] - F.URGENCIA[F.tipoDe(b).efecto]) || String(b.creado).localeCompare(String(a.creado));

  /* ---------- pines ---------- */
  const gF = el('g', {id: 'g-fallas'}, $('vp'));
  const PINES = [];
  api.alEscalar(k => PINES.forEach(o => o.g.setAttribute('transform', `translate(${o.x} ${o.y}) scale(${(k * (o.f || 1)).toFixed(4)})`)));
  // anillo que late alrededor de lo elegido, para encontrarlo entre muchos
  function anillo(g, col) {
    el('circle', {r: 14, fill: 'none', stroke: col, 'stroke-width': 4, class: 'f-anillo'}, g);
    el('circle', {r: 14, fill: 'none', stroke: '#fff', 'stroke-width': 2}, g);
  }
  function pin(x, y, cls, t, borr, hl) {
    const g = el('g', {class: 'f-pin' + (hl ? ' hl' : '')}, gF), col = borr ? '#fff' : COLOR[cls];
    if (hl) anillo(g, '#FFD23F');
    el('path', {d: 'M0 0C-3.5-7-12-10-12-19a12 12 0 1 1 24 0c0 9-8.5 12-12 19z', fill: col, stroke: borr ? '#D3261E' : '#fff', 'stroke-width': 2}, g);
    const ic = el('svg', {x: -8, y: -27, width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: borr ? '#D3261E' : cls === 'descarga' ? '#1d1300' : '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, g);
    ic.innerHTML = t ? t.icono : '<path d="M12 7v6M12 16.5v.01"/>';
    PINES.push({g, x, y, f: hl ? 1.5 : 1});
    return g;
  }
  // falla vista desde Mediciones: un puntito chico y tenue, que no se puede tocar
  function puntito(x, y, col) {
    const g = el('g', {class: 'f-punto'}, gF);
    el('circle', {r: 4, fill: col, stroke: '#fff', 'stroke-width': 1}, g);
    PINES.push({g, x, y});
  }
  function pintarPines() {
    gF.replaceChildren(); PINES.length = 0;
    if (mostrarPines) {
      const ver = FALLAS && filtro === 'reparadas' ? todas.filter(f => f.estado === 'reparada') : pend();
      // la elegida va al final, para que quede encima de las demás
      ver.slice().sort((a, b) => (a.id === sel) - (b.id === sel)).forEach(f => {
        if (FALLAS && filtro === 'mediciones' && f.id !== sel) { puntito(f.x, f.y, COLOR[claseDe(f)]); return; }
        const g = pin(f.x, f.y, claseDe(f), F.tipoDe(f), false, f.id === sel);
        const ti = document.createElementNS(NS, 'title'); ti.textContent = F.tipoDe(f).nombre + (f.linea ? ' · ' + f.linea : ''); g.prepend(ti);
        g.addEventListener('click', e => { e.stopPropagation(); if (api.drag.moved) return; FALLAS ? abrirVer(f.id) : location.assign('/fallas/#' + f.id); });
      });
    }
    if (borrador) pin(borrador.x, borrador.y, 'corte', borrador.tipo ? F.TIPO[borrador.tipo] : null, true);
    api.reescalar();
  }

  /* botón sobre el mapa (en el celular la tarjeta queda abajo del mapa) */
  const movil = () => matchMedia('(max-width:900px)').matches;
  // Dos botones redondos sobre el mapa, en el mismo renglón: rojo = reportar falla, naranja = anotar medición.
  const acciones = FALLAS ? h('div', 'f-acciones') : null, btnF = FALLAS ? h('button', 'f-ac falla') : null, btnM = FALLAS ? h('button', 'f-ac med') : null;
  if (acciones) {
    btnF.type = btnM.type = 'button';
    btnF.onclick = () => { if (!marcando && (filtro === 'mediciones' || filtro === 'plan')) filtro = 'pendientes'; ponerMarcando(!marcando); };
    btnM.onclick = () => { if (!midiendo) filtro = 'mediciones'; ponerMidiendo(!midiendo); };
    acciones.append(btnF, btnM); $('mapwrap').appendChild(acciones);
  }
  function pintarAcciones() {
    if (!acciones) return;
    const pon = (b, activo, icono, txt) => {
      b.innerHTML = activo ? ICONO_X : icono; b.setAttribute('aria-pressed', activo ? 'true' : 'false');
      b.title = activo ? 'Cancelar' : txt; b.setAttribute('aria-label', activo ? 'Cancelar: ' + txt.toLowerCase() : txt);
    };
    pon(btnF, marcando, ICONO_PIN, 'Reportar falla'); pon(btnM, midiendo, ICONO_MED, 'Anotar medición');
  }

  /* ---------- tarjeta del panel ---------- */
  const card = h('section', 'card f-card'); card.setAttribute('aria-live', 'polite');
  const panel = document.querySelector('.panel');
  if (FALLAS) panel.insertBefore(card, panel.firstChild);
  // En el mapa (solo para ver): un botón sobre el mapa para mostrar las fallas, apagado al abrir.
  const capaF = !FALLAS && $('capas') ? h('button') : null, irF = capaF ? h('a', null, 'Ver en Mantenimiento ›') : null;
  if (capaF) {
    capaF.type = 'button'; irF.href = '/fallas/'; irF.hidden = true;
    capaF.onclick = () => { mostrarPines = !mostrarPines; pintarCapa(); pintarPines(); };
    $('capas').prepend(capaF); capaF.after(irF);
  }
  function pintarCapa() {
    if (!capaF) return;
    const n = pend().length;
    capaF.setAttribute('aria-pressed', mostrarPines ? 'true' : 'false');
    capaF.innerHTML = '<i></i>Fallas'; if (n) capaF.appendChild(h('span', 'cuenta', String(n)));
    irF.hidden = !(mostrarPines && n);
  }

  function resumen(cont) {
    const p = pend();
    const ef = efectos(p), sinM = api.medir(vacio()) - api.medir(ef);
    const filas = [];
    if (sinM > 5) filas.push(['#D3261E', 'Sin corriente: ' + fmtM(sinM) + ' de cerca']);
    ef.baja.forEach(c => filas.push(['#E79A00', 'Corriente baja en el ' + (CIRC[c] || 'circuito')]));
    const fis = p.filter(f => F.tipoDe(f).efecto === 'fisico').length;
    if (fis) filas.push(['#2E6BE6', fis + (fis === 1 ? ' daño físico' : ' daños físicos')]);
    if (!filas.length) filas.push([getComputedStyle(document.documentElement).getPropertyValue('--ok') || '#2F8A4E', p.length ? 'La corriente no se ve afectada' : 'Sin fallas pendientes']);
    const r = h('div', 'f-resumen');
    filas.forEach(([c, t]) => { const d = h('div', 'r'); const i = h('i'); i.style.background = c; d.append(i, h('span', null, t)); r.appendChild(d); });
    cont.appendChild(r);
  }
  function textoSync() {
    if (est.sinSesion) return {t: 'Sin nube: las fallas se guardan solo en este teléfono.', alerta: true};
    if (est.porSubir) return {t: (est.porSubir === 1 ? '1 cambio por subir' : est.porSubir + ' cambios por subir') + ': se suben solos cuando haya señal.', alerta: true};
    if (est.errorNube) return {t: 'Sin conexión: se muestran las fallas guardadas en este teléfono.', alerta: true};
    return est.enNube ? {t: 'Al día con la nube.', alerta: false} : {t: 'Conectando…', alerta: false};
  }
  function pintarTarjeta() {
    card.replaceChildren();
    const p = pend(), t2 = h('h2', null, FALLAS ? 'Mantenimiento' : 'Fallas'), n = h('span', 'f-cuenta' + (p.length ? '' : ' cero'), p.length ? p.length + (p.length === 1 ? ' pendiente' : ' pendientes') : 'Todo bien');
    t2.appendChild(n); card.appendChild(t2);
    resumen(card);
    if (!FALLAS) return;
    pintarAcciones();
    const s = textoSync(), ps = h('p', 'f-sync' + (s.alerta ? ' alerta' : ''), s.t); card.appendChild(ps);
    const rep = todas.filter(f => f.estado === 'reparada');
    const sec = filtro === 'pendientes' || filtro === 'reparadas' ? 'fallas' : filtro;
    const tabs = h('div', 'f-tabs' + (PL ? ' tres' : '')); tabs.setAttribute('role', 'tablist');
    [['fallas', 'Fallas (' + p.length + ')'], ['mediciones', 'Mediciones (' + meds.length + ')']].concat(PL ? [['plan', 'Plan']] : []).forEach(([id, txt]) => {
      const t = h('button', 'f-tab', txt); t.type = 'button'; t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', sec === id ? 'true' : 'false');
      t.onclick = () => { if (sec === id) return; if (marcando) ponerMarcando(false); if (midiendo) ponerMidiendo(false); if (hojaEl && hoja !== 'etapa') cerrarHoja(); filtro = id === 'fallas' ? 'pendientes' : id; pintar(); }; tabs.appendChild(t);
    });
    card.appendChild(tabs);
    if (filtro === 'plan') { pintarPlan(card); return; }
    if (filtro === 'mediciones') { pintarMediciones(card); return; }
    const sub = h('div', 'f-sub');
    [['pendientes', 'Pendientes (' + p.length + ')'], ['reparadas', 'Reparadas (' + rep.length + ')']].forEach(([id, txt]) => {
      const t = h('button', null, txt); t.type = 'button'; t.setAttribute('aria-pressed', filtro === id ? 'true' : 'false');
      t.onclick = () => { filtro = id; pintar(); }; sub.appendChild(t);
    });
    card.appendChild(sub);
    const ver = (filtro === 'pendientes' ? p : rep).slice().sort(filtro === 'pendientes' ? orden : (a, b) => String(b.reparado).localeCompare(String(a.reparado)));
    if (!ver.length) { card.appendChild(h('p', 'f-vacio', filtro === 'pendientes' ? 'No hay fallas pendientes. Si encuentras una, toca el botón rojo del mapa.' : 'Todavía no hay fallas reparadas.')); return; }
    const ul = h('ul', 'f-list');
    ver.forEach(f => {
      const li = h('li'), r = h('button', 'f-row' + (sel === f.id ? ' hl' : '')); r.type = 'button';
      const t = F.tipoDe(f), ic = h('span', 'f-ico ' + claseDe(f)); ic.innerHTML = F.iconoSvg(t);
      const tx = h('span'); tx.appendChild(h('b', null, t.nombre));
      const quien = f.estado === 'reparada' ? 'Reparó ' + (f.reparo || '—') + ' · ' + cuando(f.reparado) : (f.reporto || '—') + ' · ' + cuando(f.creado);
      tx.appendChild(h('small', null, (f.linea ? f.linea + ' · ' : '') + quien));
      r.append(ic, tx, h('span', 'f-mini', (f.foto ? '📷 ' : '') + '#' + f.n));
      r.onclick = () => abrirVer(f.id, true);
      li.appendChild(r); ul.appendChild(li);
    });
    card.appendChild(ul);
  }

  /* ---------- hoja ---------- */
  let hojaEl = null;
  function cerrarHoja() { if (hojaEl) hojaEl.remove(); hojaEl = null; hoja = null; borrador = null; sel = null; borrM = null; selM = null; if (etapaSel != null) { etapaSel = null; if (PA) PA.restaurar(); } pintar(); }
  function nuevaHoja(titulo, ico) {
    if (hojaEl) hojaEl.remove();
    hojaEl = h('div', 'f-hoja'); hojaEl.setAttribute('role', 'dialog'); hojaEl.setAttribute('aria-label', titulo);
    const t = h('h3');
    if (ico) t.appendChild(ico);
    t.appendChild(document.createTextNode(titulo));
    const x = h('button', 'f-x'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar'); x.innerHTML = ICONO_X; x.onclick = () => { if (hoja === 'nueva') ponerMarcando(false); else if (hoja === 'nuevaM') ponerMidiendo(false); else cerrarHoja(); };
    hojaEl.append(x, t); document.body.appendChild(hojaEl);
    return hojaEl;
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && hojaEl) { if (hoja === 'nueva') ponerMarcando(false); else if (hoja === 'nuevaM') ponerMidiendo(false); else cerrarHoja(); } });

  // Campo de foto: botón para tomarla (o elegirla) y vista previa. Devuelve () => dataURL|null.
  function campoFoto(cont, msg) {
    let url = null;
    const box = h('div', 'f-foto'), inp = h('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'environment'); inp.hidden = true;
    const b = h('button', 'f-big sec'); b.type = 'button';
    const pintarF = () => {
      box.replaceChildren(inp);
      if (url) { const im = h('img'); im.src = url; im.alt = 'Foto de la falla'; const q = h('button', 'f-borrar', 'Quitar foto'); q.type = 'button'; q.onclick = () => { url = null; pintarF(); }; box.append(im, q); }
      else { b.innerHTML = ICONO_FOTO; b.appendChild(document.createTextNode('Tomar foto')); box.appendChild(b); }
    };
    b.onclick = () => inp.click();
    inp.onchange = async () => {
      const a = inp.files && inp.files[0]; inp.value = ''; if (!a) return;
      b.disabled = true; msg.textContent = 'Preparando foto…';
      try { url = await F.comprimir(a); msg.textContent = ''; } catch (e) { msg.textContent = 'No se pudo usar esa foto. Intenta con otra.'; }
      b.disabled = false; pintarF();
    };
    pintarF(); cont.appendChild(box);
    return () => url;
  }
  // Pide el nombre una sola vez por teléfono.
  function campoNombre(cont) {
    if (F.nombre()) return () => F.nombre();
    cont.appendChild(h('label', 'f-lbl', '¿Quién eres? (solo se pide una vez)'));
    const i = h('input'); i.type = 'text'; i.maxLength = 40; i.autocomplete = 'name'; i.placeholder = 'Tu nombre'; cont.appendChild(i);
    return () => { const v = i.value.trim(); if (v) F.ponerNombre(v); return v; };
  }

  function abrirNueva() {
    hoja = 'nueva';
    const hj = nuevaHoja('Nueva falla');
    const cerca = h('p', 'f-cerca'); hj.appendChild(cerca);
    const pintarCerca = () => {
      const t = borrador.tipo && F.TIPO[borrador.tipo];
      if (t && t.efecto === 'energizador') { const e = energizadorCerca(borrador.x, borrador.y); cerca.className = 'f-cerca'; cerca.textContent = e ? 'Energizador: ' + e.e.name : ''; return; }
      cerca.className = 'f-cerca' + (borrador.linea ? '' : ' alerta');
      cerca.textContent = borrador.linea ? 'Cerca de: ' + borrador.linea : 'No hay cerco justo aquí. Toca más cerca de la línea si la falla está en un cerco.';
    };
    pintarCerca(); hj._cerca = pintarCerca;
    if (gpsPos()) {
      const gb = h('button', 'f-gps', 'Poner donde estoy (GPS)'); gb.type = 'button';
      gb.onclick = () => { const g = gpsPos(); if (g) ponerBorrador(g.x, g.y, 3); };
      hj.appendChild(gb);
      hj.appendChild(h('p', 'f-nota-gps', 'Si no quedó en el lugar exacto, toca el mapa para moverla.'));
    }
    hj.appendChild(h('span', 'f-lbl', '¿Qué pasó?'));
    const grid = h('div', 'f-tipos');
    F.TIPOS.filter(t => !t.retirado).forEach(t => {
      const b = h('button', 'f-tipo'); b.type = 'button'; b.setAttribute('aria-pressed', borrador.tipo === t.id ? 'true' : 'false');
      b.innerHTML = F.iconoSvg(t); b.appendChild(document.createTextNode(t.nombre));
      b.onclick = () => { borrador.tipo = t.id; grid.querySelectorAll('.f-tipo').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); msg.textContent = ''; pintarCerca(); pintarPines(); };
      grid.appendChild(b);
    });
    hj.appendChild(grid);
    const msg = h('p', 'f-msg'); msg.setAttribute('role', 'status');
    hj.appendChild(h('span', 'f-lbl', 'Foto (opcional)'));
    const foto = campoFoto(hj, msg);
    hj.appendChild(h('label', 'f-lbl', 'Nota (opcional)'));
    const nota = h('textarea'); nota.maxLength = 600; nota.rows = 2; nota.placeholder = 'Ej: se rompió junto al bebedero, lleva 20 m de alambre'; hj.appendChild(nota);
    hj.appendChild(h('label', 'f-lbl', 'Lectura del medidor en kV (si traes medidor)'));
    const kv = h('input'); kv.type = 'number'; kv.inputMode = 'decimal'; kv.min = '0'; kv.max = '20'; kv.step = '0.1'; kv.placeholder = 'Ej: 2.5'; hj.appendChild(kv);
    const quien = campoNombre(hj);
    const acc = h('div', 'f-acc'), g = h('button', 'f-big', 'Guardar falla'); g.type = 'button';
    acc.appendChild(g); hj.append(acc, msg, h('p', 'f-tip', 'Si el pin quedó mal, toca otro punto del mapa para moverlo.'));
    g.onclick = () => {
      if (!borrador.tipo) { msg.textContent = 'Elige qué pasó.'; return; }
      const nom = quien(); if (!nom) { msg.textContent = 'Escribe tu nombre.'; return; }
      const t = F.TIPO[borrador.tipo], datos = {tipo: t.id, x: +borrador.x.toFixed(1), y: +borrador.y.toFixed(1), linea: borrador.linea || '', nota: nota.value.trim()};
      if (t.efecto === 'energizador') { const e = energizadorCerca(borrador.x, borrador.y); if (e) { datos.en = e.id; datos.linea = e.e.name; } }
      const v = parseFloat(kv.value); if (!isNaN(v)) datos.kv = v;
      const r = F.reportar(datos, foto());
      if (!r.ok) { msg.textContent = r.motivo; return; }
      marcando = false; svg.classList.remove('f-marcando'); borrador = null; filtro = 'pendientes';
      Cerco.aviso(est.sinSesion ? 'Falla guardada en este teléfono.' : 'Falla guardada. Se sube en cuanto haya señal.', {duracion: 3500});
      abrirVer(r.id);
    };
  }

  function ponerMarcando(on) {
    marcando = on; svg.classList.toggle('f-marcando', on);
    const hint = $('hint');
    if (on && midiendo) ponerMidiendo(false);
    if (on) { hint.textContent = 'Toca en el mapa el lugar de la falla.'; hint.hidden = false; if (hojaEl) { hojaEl.remove(); hojaEl = null; hoja = null; } sel = null;
      const g = gpsPos(); if (g) { pintar(); ponerBorrador(g.x, g.y, 3); return; } }
    else { hint.hidden = true; if (hoja === 'nueva') { hojaEl.remove(); hojaEl = null; hoja = null; } borrador = null; }
    pintar();
  }
  svg.addEventListener('click', e => {
    if (!FALLAS || !marcando) return;
    e.stopPropagation(); e.preventDefault(); if (api.drag.moved) return;
    const p = toSvg(e.clientX, e.clientY);
    ponerBorrador((p.x - view.tx) / view.s, (p.y - view.ty) / view.s);
  }, true);
  function ponerBorrador(x, y, zoom) {
    const ln = lineaCerca(x, y, 30 * api.symK());
    borrador = Object.assign(borrador || {}, ln ? {x: ln.pt[0], y: ln.pt[1], linea: L[ln.k].name} : {x, y, linea: ''});
    $('hint').hidden = true;
    if (hoja !== 'nueva') { abrirNueva(); if (movil() || zoom) api.focusAt(borrador.x, borrador.y, Math.max(view.s, zoom || 2)); }   // que el pin quede a la vista arriba de la hoja
    else { hojaEl._cerca(); if (zoom) api.focusAt(borrador.x, borrador.y, Math.max(view.s, zoom)); }
    pintarPines();
  }
  // GPS: si está prendido, la falla se pone donde estás parado (luego se puede mover tocando el mapa)
  const gpsPos = () => window.CercoGPS && CercoGPS.pos ? CercoGPS.pos() : null;

  async function ponerFoto(cont, id) {
    const c = h('p', 'f-cargafoto', 'Cargando foto…'); cont.appendChild(c);
    const url = await F.foto(id);
    if (!c.isConnected) return;
    if (!url) { c.textContent = 'La foto todavía no está disponible (se verá cuando haya señal).'; return; }
    const im = h('img', 'f-img'); im.src = url; im.alt = 'Foto'; c.replaceWith(im);
  }
  // Desde la lista: sube al mapa (en el celular la lista está abajo) y centra el punto.
  function irAlMapa(x, y) {
    if (movil()) { const mw = $('mapwrap'); if (mw.getBoundingClientRect().top < 0 || mw.getBoundingClientRect().top > innerHeight * .3) mw.scrollIntoView({behavior: 'smooth', block: 'start'}); }
    api.focusAt(x, y, 3.5);
  }
  function abrirVer(id, acercar) {
    const f = todas.find(x => x.id === id); if (!f) return;
    if (marcando) ponerMarcando(false);
    hoja = 'ver'; sel = id; borrador = null;
    if (acercar) irAlMapa(f.x, f.y);
    const t = F.tipoDe(f), ic = h('span', 'f-ico ' + claseDe(f)); ic.innerHTML = F.iconoSvg(t);
    const hj = nuevaHoja(t.nombre, ic);
    hj.appendChild(h('p', 'f-cerca', (f.linea ? f.linea + ' · ' : '') + 'Falla #' + f.n + (f.estado === 'reparada' ? ' · reparada' : ' · pendiente')));
    const im = impacto(f); hj.appendChild(h('p', 'f-impacto ' + im.cls, im.txt));
    if (etapaSel != null) { const v = h('button', 'f-borrar', '← Volver a la etapa ' + (etapaSel + 1)); v.type = 'button'; v.style.color = 'var(--fg)'; const i = etapaSel; v.onclick = () => abrirEtapa(i); hj.insertBefore(v, hj.children[2]); }
    const d1 = h('p', 'f-dato'); d1.append(h('span', null, 'Reportó: '), document.createTextNode((f.reporto || '—') + ' · ' + cuando(f.creado))); hj.appendChild(d1);
    if (f.kv != null) { const d2 = h('p', 'f-dato'); d2.append(h('span', null, 'Lectura: '), document.createTextNode(f.kv + ' kV')); hj.appendChild(d2); }
    if (f.nota) hj.appendChild(h('p', 'f-nota', f.nota));
    if (f.foto) ponerFoto(hj, f.id);
    if (f.estado === 'reparada') {
      const s = h('div', 'f-sep'); hj.appendChild(s);
      const d3 = h('p', 'f-dato'); d3.append(h('span', null, 'Reparó: '), document.createTextNode((f.reparo || '—') + ' · ' + cuando(f.reparado))); s.appendChild(d3);
      if (f.notaRep) s.appendChild(h('p', 'f-nota', f.notaRep));
      if (f.fotoRep) ponerFoto(s, f.id + '-r');
      const acc = h('div', 'f-acc'), b = h('button', 'f-big sec', 'Volver a abrir (sigue fallando)'); b.type = 'button';
      b.onclick = () => { F.reabrir(f.id); filtro = 'pendientes'; abrirVer(f.id); };
      acc.appendChild(b); hj.appendChild(acc);
    } else {
      const acc = h('div', 'f-acc'), b = h('button', 'f-big ok', 'Ya quedó reparada'); b.type = 'button';
      b.onclick = () => abrirReparar(f.id);
      acc.appendChild(b); hj.appendChild(acc);
      const conf = h('div', 'f-confirma'), del = h('button', 'f-borrar', 'Borrar (se reportó por error)'); del.type = 'button';
      del.onclick = () => {
        conf.replaceChildren(h('span', null, '¿Borrar esta falla?'));
        const si = h('button', 'f-borrar', 'Sí, borrar'); si.type = 'button'; si.onclick = () => { F.borrar(f.id); Cerco.aviso('Falla borrada.', {duracion: 3000}); cerrarHoja(); };
        const no = h('button', 'f-borrar', 'No'); no.type = 'button'; no.style.color = 'var(--muted)'; no.onclick = () => abrirVer(f.id);
        conf.append(si, no);
      };
      conf.appendChild(del); hj.appendChild(conf);
    }
    pintar();
  }
  function abrirReparar(id) {
    const f = todas.find(x => x.id === id); if (!f) return;
    hoja = 'reparar';
    const hj = nuevaHoja('¿Cómo quedó?');
    hj.appendChild(h('p', 'f-cerca', F.tipoDe(f).nombre + (f.linea ? ' · ' + f.linea : '') + ' · #' + f.n));
    const msg = h('p', 'f-msg'); msg.setAttribute('role', 'status');
    hj.appendChild(h('label', 'f-lbl', 'Nota (opcional)'));
    const nota = h('textarea'); nota.maxLength = 600; nota.rows = 2; nota.placeholder = 'Ej: se cambiaron 2 aisladores y se tensó el alambre'; hj.appendChild(nota);
    hj.appendChild(h('span', 'f-lbl', 'Foto de cómo quedó (opcional)'));
    const foto = campoFoto(hj, msg);
    const quien = campoNombre(hj);
    const acc = h('div', 'f-acc'), g = h('button', 'f-big ok', 'Guardar como reparada'), c = h('button', 'f-big sec', 'Cancelar');
    g.type = c.type = 'button'; acc.append(g, c); hj.append(acc, msg);
    c.onclick = () => abrirVer(id);
    g.onclick = () => {
      if (!quien()) { msg.textContent = 'Escribe tu nombre.'; return; }
      const r = F.reparar(id, {nota: nota.value.trim()}, foto());
      if (!r.ok) { msg.textContent = r.motivo; return; }
      Cerco.aviso('Falla marcada como reparada.', {duracion: 3000});
      cerrarHoja();
    };
  }

  /* ---------- plan por etapas (paso 3; la lógica está en /plan.js) ---------- */
  const PL = FALLAS && window.Plan && window.Potreros ? window.Plan : null, PA = api.plan;
  let plan = PL ? PL.leer() : null, etapaSel = null;
  const SWI = Object.fromEntries((api.NET.switches || []).map(s => [s.id, s]));
  const ENN = Object.fromEntries(EN.map(e => [e.id, e]));
  function fallasPlan() {
    return pend().map(f => {
      const t = F.tipoDe(f), ln = t.efecto === 'energizador' ? null : lineaCerca(f.x, f.y, 12);
      return Object.assign({}, f, {efecto: t.efecto, k: ln ? ln.k : null, en: f.en || (t.efecto === 'energizador' ? (energizadorCerca(f.x, f.y) || {}).id : null)});
    });
  }
  function calcPlan() {
    const P = PA && PA.pot(); if (!P || !PL) return null;
    return {P, ets: PL.etapas({NET: api.NET, ali: P.ali, est: P.est, fallas: fallasPlan()}, plan)};
  }
  const guardarPlan = () => { PL.guardar(plan); };
  const tituloDe = (P, id) => { const e = P.est.find(x => x.p.id === id); return e ? Potreros.titulo(e.p) : '?'; };
  function estadoEtapa(e) {
    if (e.hecha) return {cls: 'hecha', txt: 'Hecha ✓ · ' + cuando(e.hecha.fecha) + (e.hecha.kv != null ? ' · ' + e.hecha.kv + ' kV' : '')};
    if (e.problemas.length) return {cls: 'falta', txt: 'El potrero ' + e.problemas.map(x => x.p.n + ' ' + x.txt).join(', ') + ': arréglalo en el editor'};
    if (!e.lista) return {cls: 'falta', txt: 'Reparar ' + e.reparar.length + (e.reparar.length === 1 ? ' falla' : ' fallas') + ' antes de conectar'};
    return {cls: 'lista', txt: 'Lista para conectar' + (e.abrir.length ? ' · abrir ' + e.abrir.join(', ') : '')};
  }
  function pintarPlan(cont) {
    const C = calcPlan();
    if (!C) {
      cont.appendChild(h('p', 'f-vacio', 'Todavía no hay potreros. Márcalos en el editor con el botón «Potreros» y aquí podrás armar el plan.'));
      const a = h('a', 'f-link', 'Abrir el editor'); a.href = '/editor/'; cont.appendChild(a); return;
    }
    const {P, ets} = C;
    cont.appendChild(h('p', 'f-intro', 'Pon los potreros en el orden en que van a entrar los animales. En cada etapa la app te dice qué switches abrir para desconectar lo que no se usa y qué reparar antes de conectar.'));
    if (ets.length) {
      const hechas = ets.filter(e => e.hecha).length;
      cont.appendChild(h('p', 'f-sync', hechas === ets.length ? '¡Todas las etapas hechas!' : 'Etapas hechas: ' + hechas + ' de ' + ets.length));
      const ul = h('ul', 'f-list');
      ets.forEach((e, i) => {
        const li = h('li'), fila = h('div', 'f-etapa'), r = h('button', 'f-row' + (etapaSel === i ? ' hl' : '')); r.type = 'button';
        const s = estadoEtapa(e), num = h('span', 'f-num ' + s.cls, String(i + 1));
        const tx = h('span'); tx.appendChild(h('b', null, tituloDe(P, e.potId))); tx.appendChild(h('small', null, s.txt));
        r.append(num, tx, h('span', 'f-mini', '›')); r.onclick = () => abrirEtapa(i);
        const mv = (txt, lab, dis, fn) => { const b = h('button', 'f-mv', txt); b.type = 'button'; b.setAttribute('aria-label', lab); b.disabled = dis; b.onclick = fn; return b; };
        const mover = d => { const o = plan.orden, j = o.indexOf(e.potId), k = o.indexOf(ets[i + d].potId); [o[j], o[k]] = [o[k], o[j]]; guardarPlan(); if (etapaSel != null) cerrarHoja(); else pintar(); };
        fila.append(r, mv('↑', 'Subir', i === 0, () => mover(-1)), mv('↓', 'Bajar', i === ets.length - 1, () => mover(1)),
          mv('✕', 'Quitar del plan', false, () => { plan.orden = plan.orden.filter(x => x !== e.potId); delete plan.hechas[e.potId]; guardarPlan(); if (etapaSel != null) cerrarHoja(); else pintar(); }));
        li.appendChild(fila); ul.appendChild(li);
      });
      cont.appendChild(ul);
    }
    const libres = P.est.filter(e => e.c && !e.abierto && !e.juntoCon && !plan.orden.includes(e.p.id)).sort((a, b) => a.p.n - b.p.n);
    if (libres.length) {
      const fila = h('div', 'f-add'), s = h('select'); s.setAttribute('aria-label', 'Potrero para agregar al plan');
      libres.forEach(e => { const o = h('option', null, Potreros.titulo(e.p) + ' · ' + Potreros.fmtHa(e.c.ha) + (e.p.tipo && e.p.tipo !== 'potrero' ? ' · ' + Potreros.TIPO[e.p.tipo].nombre : '')); o.value = e.p.id; s.appendChild(o); });
      const b = h('button', 'f-big', ets.length ? 'Agregar' : 'Agregar primero'); b.type = 'button';
      b.onclick = () => { plan.orden.push(s.value); guardarPlan(); pintar(); };
      fila.append(s, b); cont.appendChild(fila);
    } else if (!ets.length) cont.appendChild(h('p', 'f-vacio', 'No hay potreros cerrados. Revisa en el editor que estén cerrados.'));
  }
  function botonSw(id, cls) {
    const sw = SWI[id], b = h('button', 'f-sw' + (cls ? ' ' + cls : '')); b.type = 'button';
    b.append(document.createTextNode(id)); if (sw) b.appendChild(h('small', null, sw.name));
    b.title = 'Ver el switch en el mapa'; b.onclick = () => { if (sw) api.focusAt(sw.pos[0], sw.pos[1], 4); };
    return b;
  }
  function filaFalla(f) {
    const r = h('button', 'f-row'); r.type = 'button';
    const t = F.tipoDe(f), ic = h('span', 'f-ico ' + claseDe(f)); ic.innerHTML = F.iconoSvg(t);
    const tx = h('span'); tx.appendChild(h('b', null, t.nombre)); tx.appendChild(h('small', null, f.linea || ''));
    r.append(ic, tx, h('span', 'f-mini', '#' + f.n)); r.onclick = () => abrirVer(f.id, true);
    const li = h('li'); li.appendChild(r); return li;
  }
  let kvEscrito = {};
  function abrirEtapa(i, sinMover) {
    const C = calcPlan(), e = C && C.ets[i]; if (!e) { cerrarHoja(); return; }
    if (marcando) ponerMarcando(false);
    const P = C.P, nueva = e.potreros.find(x => x.p.id === e.potId);
    hoja = 'etapa'; etapaSel = i; sel = null; borrador = null;
    const hj = nuevaHoja('Etapa ' + (i + 1) + ' · ' + tituloDe(P, e.potId));
    const viejos = e.potreros.filter(x => x.p.id !== e.potId).map(x => Potreros.titulo(x.p));
    hj.appendChild(h('p', 'f-cerca', (viejos.length ? 'Se suma a ' + viejos.join(', ') + '. ' : '') + 'Con corriente: ' + fmtM(e.needM) + ' de alambre.'));
    const s = estadoEtapa(e);
    hj.appendChild(h('p', 'f-impacto ' + (s.cls === 'hecha' ? 'reparada' : s.cls === 'lista' ? 'lista' : 'descarga'), s.cls === 'lista' ? 'Lista: no hay fallas en lo que se conecta.' : s.txt + '.'));
    e.problemas.forEach(x => hj.appendChild(h('p', 'f-txt', 'El potrero ' + Potreros.titulo(x.p) + ' ' + x.txt + '. Conecta el alambre o pon la puerta en el editor.')));
    let paso = 1;
    const sec = txt => hj.appendChild(h('span', 'f-lbl', (paso++) + '. ' + txt));
    // 1. abrir
    sec('Abre estos switches');
    if (e.abrir.length) { const d = h('div', 'f-sws'); e.abrir.forEach(id => d.appendChild(botonSw(id))); hj.appendChild(d); hj.appendChild(h('p', 'f-tip', 'Así lo que no se usa queda desconectado y sus fallas no le bajan la corriente a esta etapa. En el mapa se ve gris.')); }
    else hj.appendChild(h('p', 'f-txt', 'Ninguno: todo lo que tiene corriente se usa en esta etapa.'));
    if (e.cerrar.length) { sec('Deja cerrados'); const d = h('div', 'f-sws'); e.cerrar.forEach(id => d.appendChild(botonSw(id, 'cerrar'))); hj.appendChild(d); }
    // reparar
    sec('Repara antes de conectar');
    if (e.reparar.length) { const ul = h('ul', 'f-list'); e.reparar.forEach(f => ul.appendChild(filaFalla(f))); hj.appendChild(ul); }
    else hj.appendChild(h('p', 'f-txt', 'Nada: ya puedes conectar.'));
    // sin switch para separar: el planeador lo deduce
    if (e.grupos.length) {
      sec('Se queda con corriente aunque no se use');
      e.grupos.slice(0, 6).forEach(g => {
        const d = h('div', 'f-grupo'); d.appendChild(document.createTextNode('«' + g.nombre + '» y lo que sigue (' + fmtM(g.m) + ') no tiene switch para desconectarlo. Si tiene fallas, también hay que repararlas. Aquí convendría un switch. '));
        if (g.pos) { const b = h('button', null, 'Ver dónde'); b.type = 'button'; b.onclick = () => api.focusAt(g.pos[0], g.pos[1], 3.5); d.appendChild(b); }
        hj.appendChild(d);
      });
    }
    if (e.conviene.length) { sec('Conviene revisar (no detiene la etapa)'); const ul = h('ul', 'f-list'); e.conviene.forEach(f => ul.appendChild(filaFalla(f))); hj.appendChild(ul); }
    if (e.esperan.length) hj.appendChild(h('p', 'f-tip', e.esperan.length + (e.esperan.length === 1 ? ' falla puede esperar: queda' : ' fallas pueden esperar: quedan') + ' en lo desconectado.'));
    if (e.apagar.length) hj.appendChild(h('p', 'f-tip', e.apagar.map(id => ENN[id] ? ENN[id].name : id).join(' y ') + (e.apagar.length === 1 ? ' no se usa' : ' no se usan') + ' en esta etapa.'));
    // marcar como hecha
    const acc = h('div', 'f-acc'), msg = h('p', 'f-msg'); msg.setAttribute('role', 'status');
    if (e.hecha) {
      hj.appendChild(h('p', 'f-dato', 'Hecha: ' + cuando(e.hecha.fecha) + (e.hecha.quien ? ' · ' + e.hecha.quien : '') + (e.hecha.kv != null ? ' · lectura ' + e.hecha.kv + ' kV' : '')));
      const b = h('button', 'f-borrar', 'Deshacer (todavía no está hecha)'); b.type = 'button';
      b.onclick = () => { delete plan.hechas[e.potId]; guardarPlan(); abrirEtapa(i, true); };
      acc.appendChild(b);
    } else {
      hj.appendChild(h('label', 'f-lbl', 'Lectura del medidor al conectar, en kV (opcional)'));
      const kv = h('input'); kv.type = 'number'; kv.inputMode = 'decimal'; kv.min = '0'; kv.max = '20'; kv.step = '0.1'; kv.placeholder = 'Ej: 7.5'; hj.appendChild(kv);
      if (kvEscrito.pot === e.potId) kv.value = kvEscrito.v;   // si llegan cambios mientras escribes, no se pierde
      kv.oninput = () => { kvEscrito = {pot: e.potId, v: kv.value}; };
      const b = h('button', 'f-big ok', 'Ya quedó conectada'); b.type = 'button';
      const antes = C.ets.findIndex((x, j) => j < i && !x.hecha);
      if (antes >= 0) { b.disabled = true; b.style.opacity = '.5'; msg.textContent = 'Primero termina la etapa ' + (antes + 1) + ': las etapas van en orden.'; }
      else if (!e.lista) { b.disabled = true; b.style.opacity = '.5'; msg.textContent = 'Primero repara lo de arriba: no se conecta nada con fallas.'; }
      b.onclick = () => {
        const v = parseFloat(kv.value); plan.hechas[e.potId] = {fecha: new Date().toISOString(), quien: F.nombre() || ''};
        if (!isNaN(v)) plan.hechas[e.potId].kv = v;
        kvEscrito = {}; guardarPlan(); Cerco.aviso('Etapa ' + (i + 1) + ' hecha.', {duracion: 3000}); abrirEtapa(i, true);
      };
      acc.appendChild(b);
    }
    hj.append(acc, msg);
    hj.appendChild(h('p', 'f-tip', 'El plan se guarda en este teléfono.'));
    // el mapa muestra la etapa: lo desconectado en gris y solo sus potreros de color
    PA.abrir(e.abrir); P.ver(e.potreros.map(x => x.p.id));
    if (!sinMover && nueva) api.focusAt(nueva.c.x, nueva.c.y, Math.max(view.s, 1.6));
    pintarPines(); pintarTarjeta();
  }

  /* ---------- mediciones: lo que marca el buscador de fallas (kV, amperes y hacia dónde marca tierra) ---------- */
  const ICONO_MED = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16a8 8 0 1 1 16 0"/><path d="m12 16 4-5"/><path d="M4 20h16"/></svg>';
  const COLS = ['#E86A10', '#2E8BFF', '#9B5DE5', '#2BB673'];
  let selM = null, rangoM = 'hoy';
  const DIA = 864e5;
  const enRango = m => {
    if (rangoM === 'todas') return true;
    const c = new Date(m.creado);
    if (rangoM === 'hoy') return c.toDateString() === new Date().toDateString();
    return Date.now() - c.getTime() <= 7 * DIA;
  };
  const medsVer = () => meds.filter(enRango);
  const gM = el('g', {id: 'g-med'}, $('vp'));
  const MARCAS = [];
  // de lejos las mediciones son solo un punto; el texto sale al acercarse
  api.alEscalar(k => gM.classList.toggle('lejos', k > 1.3));
  api.alEscalar(k => MARCAS.forEach(o => o.g.setAttribute('transform', `translate(${o.x} ${o.y}) scale(${(k * (o.f || 1)).toFixed(4)})`)));
  const lect = (kv, a) => [kv != null ? kv + ' kV' : '', a != null ? a + ' A' : ''].filter(Boolean).join(' · ');
  const corta = (kv, a) => kv != null ? kv + ' kV' : a != null ? a + ' A' : '—';
  // prueba de switch: lectura con el switch cerrado (kv, a) y abierto (kvAbierto, aAbierto), en el mismo punto
  const esPrueba = m => m && m.prueba === 'switch';
  const etiqueta = m => esPrueba(m) ? (m.sw ? m.sw + ': ' : '') + corta(m.kv, m.a) + ' → ' + corta(m.kvAbierto, m.aAbierto) : lect(m.kv, m.a);
  // el switch más cercano al punto (para la prueba de switch)
  function switchCerca(x, y, radio) {
    let best = null;
    (api.NET.switches || []).forEach(s => { const d = Math.hypot(s.pos[0] - x, s.pos[1] - y); if (d <= radio && (!best || d < best.d)) best = {id: s.id, d}; });
    return best && best.id;
  }
  // dirección del alambre en ese punto (para ofrecer las dos flechas posibles)
  function tangente(k, x, y) {
    const ln = L[k], pts = ln.via === 'br' ? [ln.pa].concat(ln.pts) : fullPts(ln);
    let best = null;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy || 1;
      let s = ((x - a[0]) * dx + (y - a[1]) * dy) / q; s = Math.max(0, Math.min(1, s));
      const d = Math.hypot(a[0] + s * dx - x, a[1] + s * dy - y);
      if (!best || d < best.d) best = {d, dx, dy};
    }
    if (!best) return null;
    const n = Math.hypot(best.dx, best.dy) || 1;
    return [best.dx / n, best.dy / n];
  }
  const RUMBOS = ['el este', 'el noreste', 'el norte', 'el noroeste', 'el oeste', 'el suroeste', 'el sur', 'el sureste'];
  const rumbo = d => RUMBOS[((Math.round(Math.atan2(-d[1], d[0]) / (Math.PI / 4)) % 8) + 8) % 8];
  const flechaSvg = (d, col) => {
    const ang = Math.atan2(d[1], d[0]) * 180 / Math.PI;
    return `<svg viewBox="-12 -12 24 24" aria-hidden="true"><g transform="rotate(${ang.toFixed(1)})"><path d="M-8 0H5" stroke="${col}" stroke-width="3.2" stroke-linecap="round"/><path d="M0-6 7 0 0 6" fill="none" stroke="${col}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
  };
  function flechaMapa(g, d, col, n) {
    const LA = 34, ex = d[0] * LA, ey = d[1] * LA, ang = Math.atan2(d[1], d[0]) * 180 / Math.PI;
    el('line', {x1: 0, y1: 0, x2: ex, y2: ey, stroke: '#000', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: .5}, g);
    el('line', {x1: 0, y1: 0, x2: ex, y2: ey, stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round'}, g);
    el('path', {d: 'M-9-8 3 0-9 8z', fill: col, stroke: '#000', 'stroke-width': 1.2, 'stroke-linejoin': 'round', transform: `translate(${ex.toFixed(1)} ${ey.toFixed(1)}) rotate(${ang.toFixed(1)})`}, g);
    if (n) {
      const c = el('g', {transform: `translate(${(ex + d[0] * 15).toFixed(1)} ${(ey + d[1] * 15).toFixed(1)})`}, g);
      el('circle', {r: 9, fill: col, stroke: '#fff', 'stroke-width': 1.5}, c);
      const tx = el('text', {'text-anchor': 'middle', y: 4.5, fill: '#fff', 'font-size': 12, 'font-weight': 800, 'font-family': 'system-ui,sans-serif'}, c); tx.textContent = n;
    }
  }
  function marca(x, y, m, opciones, hl) {
    const g = el('g', {class: 'f-pin' + (hl ? ' hl' : '')}, gM);
    if (hl) anillo(g, '#FFD23F');
    if (opciones) opciones.forEach((d, i) => flechaMapa(g, d, COLS[i], i + 1));
    else if (m.dir) flechaMapa(g, m.dir, COLS[0]);
    el('circle', {r: 6, fill: COLS[0], stroke: '#fff', 'stroke-width': 2}, g);
    const txt = !opciones && etiqueta(m);
    if (txt) {
      const w = txt.length * 7 + 14, yy = m.dir && m.dir[1] < -0.4 ? 12 : -32;   // la etiqueta del lado contrario a la flecha
      const eq = el('g', {class: 'f-etq'}, g);
      el('rect', {x: -w / 2, y: yy, width: w, height: 20, rx: 6, fill: 'rgba(10,16,13,.88)', stroke: COLS[0], 'stroke-width': 1.2}, eq);
      const tx = el('text', {x: 0, y: yy + 14, 'text-anchor': 'middle', fill: '#fff', 'font-size': 12, 'font-weight': 700, 'font-family': 'system-ui,sans-serif'}, eq); tx.textContent = txt;
    }
    MARCAS.push({g, x, y, f: hl ? 1.4 : 1});
    return g;
  }
  function pintarMed() {
    gM.replaceChildren(); MARCAS.length = 0;
    if (FALLAS && filtro === 'mediciones') meds.filter(m => enRango(m) || m.id === selM).sort((a, b) => (a.id === selM) - (b.id === selM)).forEach(m => {
      const g = marca(m.x, m.y, m, null, m.id === selM);
      const ti = document.createElementNS(NS, 'title'); ti.textContent = 'Medición: ' + (etiqueta(m) || '—'); g.prepend(ti);
      g.addEventListener('click', e => { e.stopPropagation(); if (api.drag.moved || midiendo) return; abrirVerM(m.id); });
    });
    if (borrM) marca(borrM.x, borrM.y, borrM, borrM.dir ? null : borrM.opc);   // sin dirección elegida, se ven las flechas posibles
    api.reescalar();
  }

  // Tocar el mapa vacío cierra el detalle de una falla o medición (no mientras se reporta o se mide).
  svg.addEventListener('click', e => {
    if (!FALLAS || marcando || midiendo || api.drag.moved) return;
    if (hoja !== 'ver' && hoja !== 'verM') return;
    if (e.target.closest && e.target.closest('.f-pin')) return;
    cerrarHoja();
  });
  function ponerMidiendo(on) {
    if (on && marcando) ponerMarcando(false);
    midiendo = on; svg.classList.toggle('f-marcando', on);
    const hint = $('hint');
    if (on) {
      hint.textContent = 'Toca en el mapa dónde mediste.'; hint.hidden = false;
      if (hojaEl) { hojaEl.remove(); hojaEl = null; hoja = null; } selM = null;
      const g = gpsPos(); if (g) { pintar(); ponerBorrM(g.x, g.y, 3); return; }
    } else { hint.hidden = true; if (hoja === 'nuevaM') { hojaEl.remove(); hojaEl = null; hoja = null; } borrM = null; }
    pintar();
  }
  svg.addEventListener('click', e => {
    if (!FALLAS || !midiendo) return;
    e.stopPropagation(); e.preventDefault(); if (api.drag.moved) return;
    const p = toSvg(e.clientX, e.clientY);
    ponerBorrM((p.x - view.tx) / view.s, (p.y - view.ty) / view.s);
  }, true);
  function ponerBorrM(x, y, zoom) {
    const ln = lineaCerca(x, y, 30 * api.symK());
    const t = ln ? tangente(ln.k, ln.pt[0], ln.pt[1]) : null;
    borrM = Object.assign(borrM || {}, ln ? {x: ln.pt[0], y: ln.pt[1], linea: L[ln.k].name} : {x, y, linea: ''},
      {opc: t ? [t, [-t[0], -t[1]]] : [[0, -1], [1, 0], [0, 1], [-1, 0]], dir: null, sinDir: true});   // casi siempre no marca dirección: ya viene elegido
    borrM.swCerca = switchCerca(borrM.x, borrM.y, Math.max(14, 30 * api.symK()));
    if (borrM.modo == null) borrM.modo = borrM.swCerca ? 'switch' : 'normal';
    $('hint').hidden = true;
    if (hoja !== 'nuevaM') { abrirNuevaM(); if (movil() || zoom) api.focusAt(borrM.x, borrM.y, Math.max(view.s, zoom || 2)); }
    else { hojaEl._pos(); if (zoom) api.focusAt(borrM.x, borrM.y, Math.max(view.s, zoom)); }
    pintarMed();
  }
  function abrirNuevaM() {
    hoja = 'nuevaM';
    const ic = h('span', 'f-ico med'); ic.innerHTML = ICONO_MED;
    const hj = nuevaHoja('Nueva medición', ic);
    const cerca = h('p', 'f-cerca'); hj.appendChild(cerca);
    if (gpsPos()) {
      const gb = h('button', 'f-gps', 'Poner donde estoy (GPS)'); gb.type = 'button';
      gb.onclick = () => { const g = gpsPos(); if (g) ponerBorrM(g.x, g.y, 3); };
      hj.append(gb, h('p', 'f-nota-gps', 'Si no quedó en el lugar exacto, toca el mapa para moverla.'));
    }
    hj.appendChild(h('span', 'f-lbl', '¿Qué mediste?'));
    const modos = h('div', 'f-sub'); hj.appendChild(modos);
    const swLinea = h('p', 'f-tip'); hj.appendChild(swLinea);
    const campo = (dos, lab, ph, max) => {
      const l = h('label', null, lab), i = h('input'); i.type = 'number'; i.inputMode = 'decimal'; i.step = 'any'; i.min = '0'; i.max = String(max); i.placeholder = ph;
      l.appendChild(i); dos.appendChild(l); return i;
    };
    const lbl1 = h('span', 'f-lbl', 'Lo que marcó el aparato'), dos = h('div', 'f-dos');
    const kvI = campo(dos, 'Voltaje (kV)', 'Ej: 6.5', 30), aI = campo(dos, 'Amperes (A)', 'Ej: 12', 200);
    const lbl2 = h('span', 'f-lbl', 'Con el switch abierto'), dos2 = h('div', 'f-dos');
    const kv2I = campo(dos2, 'Voltaje (kV)', 'Ej: 7.8', 30), a2I = campo(dos2, 'Amperes (A)', 'Ej: 4', 200);
    hj.append(lbl1, dos, lbl2, dos2);
    const pintarModo = () => {
      const pr = borrM.modo === 'switch';
      modos.replaceChildren();
      [['normal', 'Lectura normal'], ['switch', 'Prueba de switch']].forEach(([id, txt]) => {
        const b = h('button', null, txt); b.type = 'button'; b.setAttribute('aria-pressed', borrM.modo === id ? 'true' : 'false');
        b.onclick = () => { borrM.modo = id; pintarModo(); }; modos.appendChild(b);
      });
      swLinea.hidden = !pr;
      swLinea.textContent = borrM.swCerca ? 'Switch ' + borrM.swCerca + ': anota la lectura con el switch cerrado y luego abierto, en el mismo punto.' : 'No hay un switch justo aquí: toca en el mapa junto al switch donde mediste.';
      lbl1.textContent = pr ? 'Con el switch cerrado' : 'Lo que marcó el aparato';
      lbl2.hidden = dos2.hidden = !pr;
    };
    hj.appendChild(h('span', 'f-lbl', '¿Hacia dónde marca tierra?'));
    const dirs = h('div', 'f-dirs'); hj.appendChild(dirs);
    const tip = h('p', 'f-tip', 'Las flechas con número también se ven en el mapa. Elige la que marcó el aparato.'); hj.appendChild(tip);
    const pintarDirs = () => {
      dirs.replaceChildren();
      borrM.opc.forEach((d, i) => {
        const b = h('button', 'f-dir'); b.type = 'button'; b.setAttribute('aria-pressed', borrM.dir === d ? 'true' : 'false');
        b.innerHTML = flechaSvg(d, COLS[i]); b.appendChild(document.createTextNode((i + 1) + '. Hacia ' + rumbo(d)));
        b.onclick = () => { borrM.dir = borrM.dir === d ? null : d; borrM.sinDir = !borrM.dir; pintarDirs(); pintarMed(); };
        dirs.appendChild(b);
      });
      const n = h('button', 'f-dir ninguna', 'No marcó dirección'); n.type = 'button'; n.setAttribute('aria-pressed', borrM.sinDir ? 'true' : 'false');
      n.onclick = () => { borrM.sinDir = true; borrM.dir = null; pintarDirs(); pintarMed(); };
      dirs.appendChild(n);
    };
    hj._pos = () => {
      cerca.className = 'f-cerca' + (borrM.linea ? '' : ' alerta');
      cerca.textContent = borrM.linea ? 'Cerca de: ' + borrM.linea : 'No hay cerco justo aquí. Toca más cerca de la línea si mediste en un cerco.';
      pintarDirs(); pintarModo();
    };
    hj._pos();
    hj.appendChild(h('span', 'f-lbl', 'Nota (opcional)'));
    const notaI = h('input'); notaI.type = 'text'; notaI.maxLength = 200; notaI.placeholder = 'Ej: después del switch S6'; hj.appendChild(notaI);
    const quien = campoNombre(hj);
    const acc = h('div', 'f-acc'), msg = h('p', 'f-msg');
    const g = h('button', 'f-big med'); g.type = 'button'; g.innerHTML = ICONO_MED; g.appendChild(document.createTextNode('Guardar medición'));
    g.onclick = () => {
      const num = i => { const v = i.value.trim(); return v === '' ? null : parseFloat(v.replace(',', '.')); };
      const kv = num(kvI), a = num(aI), pr = borrM.modo === 'switch', kv2 = pr ? num(kv2I) : null, a2 = pr ? num(a2I) : null;
      const malo = (v, max) => v != null && !(v >= 0 && v <= max);
      if (pr && !borrM.swCerca) { msg.textContent = 'Toca en el mapa junto al switch donde mediste.'; return; }
      if (kv == null && a == null) { msg.textContent = pr ? 'Anota la lectura con el switch cerrado (voltaje o amperes).' : 'Anota al menos el voltaje o los amperes.'; return; }
      if (pr && kv2 == null && a2 == null) { msg.textContent = 'Anota la lectura con el switch abierto (voltaje o amperes).'; return; }
      if (malo(kv, 30) || malo(kv2, 30) || malo(a, 200) || malo(a2, 200)) { msg.textContent = 'Revisa los números: el voltaje va de 0 a 30 kV y los amperes de 0 a 200.'; return; }
      if (!borrM.dir && !borrM.sinDir) borrM.sinDir = true;
      const nom = quien(); if (!nom) { msg.textContent = 'Escribe tu nombre.'; return; }
      const datos = {x: +borrM.x.toFixed(1), y: +borrM.y.toFixed(1), linea: borrM.linea, kv, a,
        dir: borrM.dir ? [+borrM.dir[0].toFixed(4), +borrM.dir[1].toFixed(4)] : null, nota: notaI.value.trim(), midio: nom};
      if (pr) Object.assign(datos, {prueba: 'switch', sw: borrM.swCerca, kvAbierto: kv2, aAbierto: a2});
      const r = F.medir(datos);
      if (!r.ok) { msg.textContent = r.motivo; return; }
      midiendo = false; svg.classList.remove('f-marcando'); borrM = null;
      if (hojaEl) hojaEl.remove(); hojaEl = null; hoja = null;
      if (window.Cerco && Cerco.aviso) Cerco.aviso('Medición guardada.');
      pintar();
    };
    acc.appendChild(g); hj.append(acc, msg);
  }
  function pintarMediciones(cont) {
    cont.appendChild(h('p', 'f-intro', 'Anota lo que marca el buscador de fallas: voltaje, amperes y hacia dónde marca tierra. En el mapa, la flecha apunta hacia la posible tierra. Junto a un switch puedes anotar la prueba de switch: la lectura con el switch cerrado y luego abierto.'));
    if (!meds.length) { cont.appendChild(h('p', 'f-vacio', 'Todavía no hay mediciones. Toca el botón naranja del mapa.')); return; }
    const sub = h('div', 'f-sub');
    [['hoy', 'Hoy'], ['7d', '7 días'], ['todas', 'Todas']].forEach(([id, txt]) => {
      const n = id === rangoM ? medsVer().length : null;
      const b = h('button', null, txt + (n != null ? ' (' + n + ')' : '')); b.type = 'button'; b.setAttribute('aria-pressed', rangoM === id ? 'true' : 'false');
      b.onclick = () => { rangoM = id; pintar(); }; sub.appendChild(b);
    });
    cont.appendChild(sub);
    const ver = medsVer();
    if (!ver.length) { cont.appendChild(h('p', 'f-vacio', rangoM === 'hoy' ? 'Hoy todavía no hay mediciones. Las anteriores están en «7 días» o «Todas».' : 'No hay mediciones en estos días. Toca «Todas» para ver las anteriores.')); return; }
    const ul = h('ul', 'f-list');
    ver.sort((a, b) => String(b.creado).localeCompare(String(a.creado))).forEach(m => {
      const li = h('li'), r = h('button', 'f-row' + (selM === m.id ? ' hl' : '')); r.type = 'button';
      const ic = h('span', 'f-ico med'); ic.innerHTML = m.dir ? flechaSvg(m.dir, '#fff') : ICONO_MED;
      const tx = h('span'); tx.appendChild(h('b', null, etiqueta(m) || 'Medición'));
      tx.appendChild(h('small', null, (esPrueba(m) ? 'Prueba de switch (cerrado → abierto) · ' : '') + (m.dir ? 'Tierra hacia ' + rumbo(m.dir) + ' · ' : '') + (m.linea ? m.linea + ' · ' : '') + (m.midio || '—') + ' · ' + cuando(m.creado)));
      r.append(ic, tx, h('span', 'f-mini', ''));
      r.onclick = () => abrirVerM(m.id, true);
      li.appendChild(r); ul.appendChild(li);
    });
    cont.appendChild(ul);
  }
  function abrirVerM(id, acercar) {
    const m = meds.find(x => x.id === id); if (!m) return;
    if (midiendo) ponerMidiendo(false);
    hoja = 'verM'; selM = id; borrM = null;
    if (acercar) irAlMapa(m.x, m.y);
    const ic = h('span', 'f-ico med'); ic.innerHTML = ICONO_MED;
    const hj = nuevaHoja(etiqueta(m) || 'Medición', ic);
    const dato = (k, v) => { const p = h('p', 'f-dato'); p.append(h('span', null, k + ': '), document.createTextNode(v)); hj.appendChild(p); };
    if (esPrueba(m)) {
      dato('Prueba de switch', m.sw || '—');
      dato('Con el switch cerrado', lect(m.kv, m.a) || '—');
      dato('Con el switch abierto', lect(m.kvAbierto, m.aAbierto) || '—');
    } else {
      dato('Voltaje', m.kv != null ? m.kv + ' kV' : '—');
      dato('Amperes', m.a != null ? m.a + ' A' : '—');
    }
    dato('Tierra', m.dir ? 'hacia ' + rumbo(m.dir) : 'no marcó dirección');
    if (m.linea) dato('Cerco', m.linea);
    dato('Midió', (m.midio || '—') + ' · ' + cuando(m.creado));
    if (m.nota) hj.appendChild(h('p', 'f-nota', m.nota));
    const sep = h('div', 'f-sep'), bb = h('button', 'f-borrar', 'Borrar medición'); bb.type = 'button';
    bb.onclick = () => {
      sep.replaceChildren();
      const c = h('div', 'f-confirma'); c.appendChild(h('span', null, '¿Borrar esta medición?'));
      const si = h('button', 'f-borrar', 'Sí, borrar'); si.type = 'button'; si.onclick = () => { F.borrarMedicion(m.id); if (window.Cerco && Cerco.aviso) Cerco.aviso('Medición borrada.'); cerrarHoja(); };
      const no = h('button', 'f-borrar', 'No'); no.type = 'button'; no.style.color = 'var(--muted)'; no.onclick = () => abrirVerM(m.id);
      c.append(si, no); sep.appendChild(c);
    };
    sep.appendChild(bb); hj.appendChild(sep);
    pintar();
  }

  /* ---------- todo junto ---------- */
  function pintar() {
    if (FALLAS) api.ponerEfectos(efectos(pend()));
    pintarPines(); pintarMed(); pintarTarjeta(); pintarCapa();
  }
  F.alCambiar(s => {
    est = s; todas = s.fallas; meds = s.mediciones || [];
    if (hoja === 'verM' && selM && !meds.find(m => m.id === selM)) cerrarHoja();
    if (hoja === 'ver' && sel && !todas.find(f => f.id === sel)) cerrarHoja();
    if (hoja === 'etapa' && etapaSel != null) { abrirEtapa(etapaSel, true); return; }
    pintar();
  });
  if (FALLAS) {
    // Para quien entra desde el mapa (/fallas/#id): abrir esa falla.
    const desdeHash = () => { const id = decodeURIComponent(location.hash.slice(1)); if (id && todas.find(f => f.id === id)) abrirVer(id, true); };
    addEventListener('hashchange', desdeHash); setTimeout(desdeHash, 0);
    // El resumen de corriente del panel habla de las fallas, no de los switches.
    api.alPintar((live, onM) => {
      const p = pend(), sinM = api.medir(vacio()) - onM;
      $('pw-msg').textContent = !p.length ? 'Sin fallas pendientes.' : sinM > 5 ? 'Por las fallas pendientes hay ' + fmtM(sinM) + ' de cerca sin corriente.' : 'Las fallas pendientes no dejan cerca sin corriente.';
    });
  }
};
