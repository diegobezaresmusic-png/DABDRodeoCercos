// Plan de reparación por etapas (paso 3). Lo usa la sección de Fallas.
//
// La idea (acordada con Diego): los animales van entrando a los potreros en un orden. En cada etapa solo se
// conecta lo que se usa (los potreros de las etapas hechas más el nuevo) y lo demás se desconecta abriendo
// switches, para que una tierra en otro lado no le baje la corriente. Nada se conecta si tiene fallas de
// tierra pendientes: así lo que ya se reparó nunca lleva corriente baja y los animales no lo vuelven a romper.
//
// Entradas:
//   NET   red del mapa (RED_MAPA.convertir): cada tramo sabe de quién recibe corriente (parent) y su switch (sw)
//   ali   Potreros.alimentacion(...): por cada área, qué tramos la rodean y por dónde le llega la corriente
//   est   Potreros.estado(...): cada potrero guardado con su área de hoy
//   fallas pendientes, cada una con la línea donde cae (k) y su efecto
//
// El plan (orden y etapas hechas) se guarda en este teléfono.
(() => {
  'use strict';
  const K = 'cerco-plan-v1';
  const leer = () => { try { const v = JSON.parse(localStorage.getItem(K) || 'null'); return v && Array.isArray(v.orden) ? Object.assign({hechas: {}}, v) : {orden: [], hechas: {}}; } catch (e) { return {orden: [], hechas: {}}; } };
  const guardar = p => { try { localStorage.setItem(K, JSON.stringify(p)); return true; } catch (e) { return false; } };
  const MIN_GRUPO_M = 20;   // tramos sin switch más cortos que esto no se mencionan

  /* ---------- una etapa: qué conectar, qué abrir, qué reparar ---------- */
  function etapa(ctx, potIds) {
    const {NET, ali, est} = ctx, L = NET.lines, ENS = new Set(NET.energizers.map(e => e.id));
    const kids = {}; Object.keys(L).forEach(id => { (kids[L[id].parent] = kids[L[id].parent] || []).push(id); });

    // 1) lo que se necesita: la orilla con corriente de cada potrero y el camino desde el energizador
    const need = new Set(), potreros = [], problemas = [];
    potIds.forEach(pid => {
      const e = est.find(x => x.p.id === pid);
      if (!e) return;
      if (!e.c || e.abierto || e.juntoCon) { problemas.push({p: e.p, txt: e.juntoCon ? 'quedó junto con el ' + e.juntoCon.n : 'no está cerrado'}); return; }
      const r = ali[e.c.id]; potreros.push({p: e.p, c: e.c, r});
      if (!r) return;
      r.lineas.forEach(l => { if (l.en) need.add(l.id); });
      r.camino.forEach(id => need.add(id));
    });
    // por si acaso: todos los de arriba de un tramo necesario también se necesitan
    [...need].forEach(id => { let cur = L[id] && L[id].parent, g = 0; while (cur && L[cur] && g++ < 600) { need.add(cur); cur = L[cur].parent; } });
    const circ = new Set();
    need.forEach(id => { let cur = id, g = 0; while (cur && L[cur] && g++ < 600) cur = L[cur].parent; if (ENS.has(cur)) circ.add(cur); });

    // 2) recorrer desde cada energizador que se usa: lo que no se necesita se corta en su switch;
    //    si no tiene switch, se queda con corriente (forzado) y se sigue buscando más abajo
    const swDe = new Map();   // switch -> tramos que corta (un switch agrupado puede cortar varios)
    Object.keys(L).forEach(id => { if (L[id].sw) (swDe.get(L[id].sw) || swDe.set(L[id].sw, []).get(L[id].sw)).push(id); });
    const prohibidos = new Set([...need].map(id => L[id].sw).filter(Boolean));   // nunca abrir un switch que corta algo necesario
    const abrir = new Set(), forzado = new Set();
    const visitar = id => (kids[id] || []).forEach(k => {
      if (need.has(k)) { visitar(k); return; }
      const sw = L[k].sw;
      if (sw && !prohibidos.has(sw)) { abrir.add(sw); return; }
      forzado.add(k); visitar(k);
    });
    circ.forEach(visitar);
    const cerrar = [...new Set([...need].map(id => L[id].sw).filter(Boolean))];
    const conCorriente = new Set([...need, ...forzado]);

    // 3) tramos que no se pueden desconectar porque no tienen switch: el planeador sugiere poner uno
    const grupos = [];
    forzado.forEach(id => {
      if (forzado.has(L[id].parent)) return;   // solo la cabeza del grupo
      let m = 0; const pila = [id], ids = [];
      while (pila.length) { const x = pila.pop(); if (!forzado.has(x)) continue; ids.push(x); m += L[x].m || 0; (kids[x] || []).forEach(k => pila.push(k)); }
      // si empieza en un cable puente, se nombra por el primer alambre de verdad
      const cab = ids.find(x => L[x].via !== 'br' && L[x].pts && L[x].pts.length > 1) || id;
      if (m >= MIN_GRUPO_M) grupos.push({id, ids, m, nombre: L[cab].name, pos: L[cab].pts && L[cab].pts[0]});
    });
    grupos.sort((a, b) => b.m - a.m);

    // 4) las fallas pendientes: cuáles hay que reparar antes de conectar y cuáles pueden esperar
    const reparar = [], conviene = [], esperan = [];
    (ctx.fallas || []).forEach(f => {
      const ef = f.efecto, k = f.k;
      if (ef === 'energizador') { (circ.has(f.en) ? reparar : esperan).push(f); return; }
      if (k == null) { esperan.push(f); return; }
      if (ef === 'fisico') { (conCorriente.has(k) ? conviene : esperan).push(f); return; }
      if (f.tipo === 'switch') { const sw = L[k].sw; (need.has(k) || (sw && abrir.has(sw)) ? reparar : conCorriente.has(k) ? conviene : esperan).push(f); return; }
      if (ef === 'descarga') { (conCorriente.has(k) ? reparar : esperan).push(f); return; }
      // corte (alambre roto, sin corriente): solo detiene la etapa si ese alambre se necesita
      (need.has(k) ? reparar : forzado.has(k) ? conviene : esperan).push(f);
    });

    const metros = ids => [...ids].reduce((s, id) => s + (L[id].pts && L[id].pts.length > 1 ? L[id].m || 0 : 0), 0);
    return {potreros, problemas, need, forzado, conCorriente, circ: [...circ], apagar: [...ENS].filter(e => !circ.has(e)),
      abrir: [...abrir].sort((a, b) => a.slice(1) - b.slice(1)), cerrar: cerrar.sort((a, b) => a.slice(1) - b.slice(1)),
      grupos, reparar, conviene, esperan, lista: !reparar.length && !problemas.length,
      needM: metros(need), forzadoM: metros(forzado)};
  }

  // todas las etapas: la etapa i conecta los potreros de las etapas 1..i
  function etapas(ctx, plan) {
    const ids = plan.orden.filter(id => ctx.est.some(e => e.p.id === id));
    return ids.map((id, i) => Object.assign(etapa(ctx, ids.slice(0, i + 1)), {i, potId: id, hecha: plan.hechas[id] || null}));
  }

  window.Plan = {leer, guardar, etapa, etapas};
})();
