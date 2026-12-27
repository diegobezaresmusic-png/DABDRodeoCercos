/* ---------- símbolos del cerco: un solo dibujo para el editor, el mapa y Mantenimiento ----------
   Aquí vive cómo se ve cada cosa (switch, puerta, puerta blanca, cable puente, fin de línea, nota,
   energizador, flechas y púas). Cada pantalla decide DÓNDE va cada símbolo y de qué tamaño;
   este archivo solo lo dibuja, para que las tres se vean igual y una mejora llegue a todas.
   Los símbolos se dibujan en un grupo <g> ya movido y escalado a pixeles de pantalla.
   Las cintas y arcos (puertas y cables) se dibujan en unidades del mapa con grosor fijo en pantalla. */
const SIMBOLOS = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const NSS = {'vector-effect': 'non-scaling-stroke'};
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const deg = a => (a * 180 / Math.PI).toFixed(1);
  const COL = {
    circ: ['#FFF1C9', '#6FE3EE', '#B6F36B', '#FF9EDB', '#FFB36B'],   // un color por energizador, en el orden del cerco
    cable: '#FFD23F', barb: '#D9B38C', muerto: '#9aa29c', flecha: '#FF9A3C',
  };
  const END_R = 4.8;      // punto negro de fin de línea (todos iguales)
  const SYM_REF = 5.7;    // zoom al que los símbolos tienen su tamaño completo (lo eligió Diego)
  const tam = k => Math.max(0.15, Math.min(1, k / SYM_REF));   // tamaño de los símbolos según el zoom

  // flecha del flujo de corriente (viva = naranja)
  function flecha(g, viva) {
    el('path', {d: 'M-4 -4.5 1.5 0 -4 4.5', fill: 'none', stroke: viva ? COL.flecha : COL.muerto, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, g);
  }
  // crucecita de púas de la cerca sin corriente
  function pua(g) {
    el('path', {d: 'M-3 -3.5 3 3.5M3 -3.5 -3 3.5', stroke: '#140f08', 'stroke-width': 3.6, 'stroke-linecap': 'round'}, g);
    el('path', {d: 'M-3 -3.5 3 3.5M3 -3.5 -3 3.5', stroke: COL.barb, 'stroke-width': 1.8, 'stroke-linecap': 'round'}, g);
  }
  function fin(g, cx, cy) { el('circle', {cx, cy, r: END_R, fill: '#0b0b0b'}, g); }
  function interruptor(g, ang, abierto) {
    const gg = el('g', {transform: `rotate(${deg(ang)})`}, g);
    el('rect', {class: 'sw-caja', x: -10, y: -6.5, width: 20, height: 13, rx: 3.5, fill: abierto ? '#2a0f0d' : '#E5352B', stroke: abierto ? '#FF5147' : '#fff', 'stroke-width': 1.6}, gg);
    el('path', abierto ? {d: 'M-6 2 L5 -6', stroke: '#FF5147', 'stroke-width': 2.4, 'stroke-linecap': 'round'} : {d: 'M-6 0 H6', stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round'}, gg);
    return gg;
  }
  // puerta de un alambre al otro: la cinta azul (en unidades del mapa) y la manija a la mitad
  function puertaCinta(parent, A, B, f) {
    el('line', Object.assign({x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: '#fff', 'stroke-width': Math.max(2.5, 8 * f), 'stroke-linecap': 'butt'}, NSS), parent);
    el('line', Object.assign({x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: '#1F6FE5', 'stroke-width': Math.max(1.6, 5 * f), 'stroke-linecap': 'butt'}, NSS), parent);
  }
  function manija(gg, relleno, borde) {
    el('rect', {x: -12, y: -4.5, width: 24, height: 9, rx: 4.5, fill: relleno, stroke: borde, 'stroke-width': 1.8}, gg);
    el('rect', {x: -15, y: -7.5, width: 4.5, height: 15, rx: 2, fill: relleno, stroke: borde, 'stroke-width': 1.6}, gg);
    el('rect', {x: 10.5, y: -7.5, width: 4.5, height: 15, rx: 2, fill: relleno, stroke: borde, 'stroke-width': 1.6}, gg);
  }
  function puertaManija(g, ang) { manija(el('g', {transform: `rotate(${deg(ang)})`}, g), '#1F6FE5', '#fff'); }
  // puerta vieja de un solo punto sobre el alambre
  function puertaPunto(g, ang, puesta) {
    const gg = el('g', {transform: `rotate(${(ang * 180 / Math.PI + 90).toFixed(1)})`}, g);
    el('rect', {x: -8, y: -3.2, width: 16, height: 6.4, rx: 2, fill: '#2F80ED', stroke: puesta ? '#fff' : '#cfe3ff', 'stroke-width': 1.2, 'stroke-dasharray': puesta ? null : '2 2'}, gg);
  }
  // puerta blanca: como un switch en la puerta; abierta = punteada y la manija suelta
  function puertaBlancaCinta(parent, A, B, f, abierta) {
    el('line', Object.assign({x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: '#0b0b0b', 'stroke-opacity': .8, 'stroke-width': Math.max(3.5, 9.5 * f), 'stroke-linecap': 'butt'}, NSS), parent);
    el('line', Object.assign({x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: abierta ? '#b9bfbb' : '#fff', 'stroke-width': Math.max(1.8, 5.5 * f), 'stroke-linecap': 'butt', 'stroke-dasharray': abierta ? '6 5' : null}, NSS), parent);
  }
  function puertaBlancaManija(g, ang, abierta, viva) {
    const gg = el('g', {transform: `rotate(${deg(ang)})`}, g);
    if (abierta) {   // manija suelta, colgando
      const gh = el('g', {transform: 'rotate(-35) translate(0 -9)'}, gg);
      el('rect', {x: -12, y: -4.5, width: 24, height: 9, rx: 4.5, fill: '#f4f4f4', stroke: '#E5352B', 'stroke-width': 1.8}, gh);
      return;
    }
    manija(gg, '#fff', '#141414');
    if (viva) {   // flecha: hacia dónde pasa la corriente
      const ga = el('g', {transform: 'translate(0 -13)'}, gg);
      el('path', {d: 'M-3.5 -4.2 1.5 0 -3.5 4.2', fill: 'none', stroke: '#1a1300', 'stroke-width': 3.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, ga);
      el('path', {d: 'M-3.5 -4.2 1.5 0 -3.5 4.2', fill: 'none', stroke: COL.flecha, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, ga);
    }
  }
  // cable puente: arco amarillo que brinca de un alambre al otro, con sus pinzas y la flecha.
  // grupo(x, y) da un <g> escalado a pixeles de pantalla en ese punto. Regresa el camino del arco.
  function arcoCable(A, B, f, k) {
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const h = Math.max(L * 0.2, 7 * f / k), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    return {cx: mx + nx * h * 2, cy: my + ny * h * 2, px: mx + nx * h, py: my + ny * h, ang: Math.atan2(dy, dx)};
  }
  function cable(parent, A, B, f, k, viva, grupo) {
    const a = arcoCable(A, B, f, k);
    const d = `M${A[0].toFixed(2)} ${A[1].toFixed(2)} Q${a.cx.toFixed(2)} ${a.cy.toFixed(2)} ${B[0].toFixed(2)} ${B[1].toFixed(2)}`;
    el('path', Object.assign({d, fill: 'none', stroke: '#1a1300', 'stroke-opacity': .8, 'stroke-width': Math.max(2.4, 5 * f), 'stroke-linecap': 'round'}, NSS), parent);
    el('path', Object.assign({d, fill: 'none', stroke: viva ? COL.cable : COL.muerto, 'stroke-width': Math.max(1.4, 3 * f), 'stroke-linecap': 'round', 'stroke-dasharray': viva ? null : '6 5'}, NSS), parent);
    [A, B].forEach(q => el('circle', {r: 3.6, fill: viva ? COL.cable : COL.muerto, stroke: '#1a1300', 'stroke-width': 1.5}, grupo(q[0], q[1])));   // pinzas
    if (viva) {   // sin corriente no lleva flecha
      const g = el('g', {transform: `rotate(${deg(a.ang)})`}, grupo(a.px, a.py));
      el('path', {d: 'M-3.5 -4.2 1.5 0 -3.5 4.2', fill: 'none', stroke: '#1a1300', 'stroke-width': 3.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, g);
      el('path', {d: 'M-3.5 -4.2 1.5 0 -3.5 4.2', fill: 'none', stroke: COL.flecha, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, g);
    }
    return d;
  }
  // nota: globito con texto ("Nota", o el número de la pregunta en el editor)
  function nota(g, relleno, texto) {
    el('path', {d: 'M0 0 L-4 -7 H-12 a3 3 0 0 1 -3 -3 V-25 a3 3 0 0 1 3 -3 H12 a3 3 0 0 1 3 3 V-10 a3 3 0 0 1 -3 3 H4 Z', fill: relleno, stroke: '#111', 'stroke-width': 1.2}, g);
    el('text', {x: 0, y: -13, 'text-anchor': 'middle', style: 'font:700 11.5px system-ui', fill: '#111'}, g).textContent = texto;
  }
  // energizador: círculo con rayo; apagado = rojo punteado. borde cambia el color de la orilla (selección).
  function energizador(g, col, prendido, borde) {
    if (prendido) el('circle', {r: 15, fill: 'none', stroke: col, 'stroke-width': 2, class: 'pulse', style: 'transform-box:fill-box;transform-origin:center'}, g);
    el('circle', {r: 13, fill: '#141414', stroke: borde || (prendido ? col : '#FF5147'), 'stroke-width': borde ? 3.5 : 2, 'stroke-dasharray': !prendido && !borde ? '4 3' : null}, g);
    el('path', {d: 'M1.5 -8 -5 1.5 -0.5 1.5 -2 8 5 -1.5 0.5 -1.5 Z', fill: prendido ? '#FFD23F' : '#777'}, g);
  }

  // «¿Qué es cada cosa?»: el dibujito (caja de 44x26) y lo que significa. Lo usan el editor y la simbología del mapa.
  const LEYENDA = [
    ["<path d=\"M4 13H40\" stroke=\"#FFF1C9\" stroke-width=\"3.5\"/>", "Alambre con corriente (circuito interior)"],
    ["<path d=\"M4 13H40\" stroke=\"#6FE3EE\" stroke-width=\"4\"/>", "Alambre del perímetro, con su propio energizador"],
    ["<path d=\"M4 13H40\" stroke=\"#9aa29c\" stroke-width=\"3.5\" stroke-dasharray=\"5 4\"/>", "Alambre sin corriente"],
    ["<path d=\"M4 13H40\" stroke=\"#050706\" stroke-width=\"4.5\"/><path d=\"M4 13H40\" stroke=\"#D9B38C\" stroke-width=\"2.2\"/><path d=\"M9 9.5l4 7M13 9.5l-4 7M20 9.5l4 7M24 9.5l-4 7M31 9.5l4 7M35 9.5l-4 7\" stroke=\"#D9B38C\" stroke-width=\"1.8\" stroke-linecap=\"round\"/>", "Cerca sin corriente: púas u otro alambre (casas, corrales)"],
    ["<path d=\"M18 7 25 13 18 19\" fill=\"none\" stroke=\"#FF9A3C\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>", "Hacia dónde va la corriente"],
    ["<rect x=\"12\" y=\"6\" width=\"20\" height=\"14\" rx=\"4\" fill=\"#E5352B\" stroke=\"#fff\" stroke-width=\"1.5\"/><path d=\"M16 13H28\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linecap=\"round\"/>", "Switch cerrado: pasa la corriente"],
    ["<rect x=\"12\" y=\"6\" width=\"20\" height=\"14\" rx=\"4\" fill=\"#2a0f0d\" stroke=\"#FF5147\" stroke-width=\"1.5\"/><path d=\"M16 16 27 9\" stroke=\"#FF5147\" stroke-width=\"2.5\" stroke-linecap=\"round\"/>", "Switch abierto: corta lo que sigue"],
    ["<path d=\"M2 13H12M32 13H42\" stroke=\"#FFF1C9\" stroke-width=\"3\"/><path d=\"M12 13H32\" stroke=\"#1F6FE5\" stroke-width=\"5\"/><circle cx=\"12\" cy=\"13\" r=\"3\" fill=\"#0b0b0b\" stroke=\"#fff\"/><circle cx=\"32\" cy=\"13\" r=\"3\" fill=\"#0b0b0b\" stroke=\"#fff\"/><rect x=\"15\" y=\"9\" width=\"14\" height=\"8\" rx=\"4\" fill=\"#1F6FE5\" stroke=\"#fff\" stroke-width=\"1.2\"/>", "Puerta (manija): va de un alambre a otro; por ahí no pasa la corriente"],
    ["<path d=\"M2 13H12M32 13H42\" stroke=\"#FFF1C9\" stroke-width=\"3\"/><path d=\"M12 13H32\" stroke=\"#fff\" stroke-width=\"5\"/><rect x=\"15\" y=\"9\" width=\"14\" height=\"8\" rx=\"4\" fill=\"#fff\" stroke=\"#141414\" stroke-width=\"1.2\"/>", "Puerta con corriente (blanca): como un switch en puerta. Cerrada pasa la corriente; abierta la corta"],
    ["<path d=\"M2 21H12M32 21H42\" stroke=\"#FFF1C9\" stroke-width=\"2.5\"/><path d=\"M12 21Q22 -1 32 21\" fill=\"none\" stroke=\"#1a1300\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M12 21Q22 -1 32 21\" fill=\"none\" stroke=\"#FFD23F\" stroke-width=\"3.5\" stroke-linecap=\"round\"/><circle cx=\"12\" cy=\"21\" r=\"3\" fill=\"#FFD23F\" stroke=\"#1a1300\"/><circle cx=\"32\" cy=\"21\" r=\"3\" fill=\"#FFD23F\" stroke=\"#1a1300\"/><path d=\"M20 7.5 23.5 10 20 12.5\" fill=\"none\" stroke=\"#FF9A3C\" stroke-width=\"2\" stroke-linecap=\"round\"/>", "Cable puente: pasa la corriente de un alambre a otro (la flecha dice hacia dónde)"],
    ["<circle cx=\"22\" cy=\"13\" r=\"10\" fill=\"#141414\" stroke=\"#FFF1C9\" stroke-width=\"2\"/><path d=\"M23.5 6 17.5 14.5 21.5 14.5 20 20 26.5 11.5 22.5 11.5Z\" fill=\"#FFD23F\"/>", "Energizador (de donde sale la corriente)"],
    ["<path d=\"M4 13H24\" stroke=\"#FFF1C9\" stroke-width=\"3\"/><path d=\"M24 13H40\" stroke=\"#9aa29c\" stroke-width=\"3\" stroke-dasharray=\"4 3\"/><circle cx=\"24\" cy=\"13\" r=\"4.6\" fill=\"#0b0b0b\"/>", "Fin de línea: aquí termina la corriente. Si el alambre llega a otro, va pegado al cruce. Lo puedes poner con «Agregar algo»"],
    ["<rect x=\"4\" y=\"4\" width=\"36\" height=\"18\" rx=\"3\" fill=\"rgba(120,200,80,.45)\" stroke=\"#fff\" stroke-width=\"1.2\"/><rect x=\"13\" y=\"8\" width=\"18\" height=\"10\" rx=\"3\" fill=\"rgba(10,14,12,.85)\"/><text x=\"22\" y=\"16\" text-anchor=\"middle\" style=\"font:700 7.5px system-ui\" fill=\"#fff\">7</text>", "Potrero: cada color es uno, con su número y sus hectáreas"],
    ["<path d=\"M2 13H14M30 13H42\" stroke=\"#FFF1C9\" stroke-width=\"3\"/><path d=\"M15 13H29\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-dasharray=\"3 3\"/>", "Paso abierto: tramo de menos de 10 m sin alambre (la app lo marca sola)"],
  ];

  return {LEYENDA, COL, END_R, SYM_REF, tam, flecha, pua, fin, interruptor, puertaCinta, puertaManija, puertaPunto,
    puertaBlancaCinta, puertaBlancaManija, arcoCable, cable, nota, energizador};
})();
