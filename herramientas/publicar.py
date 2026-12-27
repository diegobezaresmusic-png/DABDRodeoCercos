# Genera la carpeta publicar/ que sube Cloudflare.
# Envuelve las páginas del mapa y del editor (construir.py) en un documento completo con los metadatos de PWA,
# y escribe UNA sola vez lo que comparten: datos/cerco.json (el cerco, bajado de la nube), datos/rancho.jpg (la foto)
# y cerco.js (cómo se carga el cerco). Además íconos, manifest y service worker.
#
# Uso (desde la raíz del proyecto):  python herramientas/publicar.py
import hashlib, json, shutil
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / 'publicar'
# --local: arma una copia en local/ SIN nube (nada se lee ni se guarda en Supabase), para probar antes de publicar
LOCAL = '--local' in __import__('sys').argv
if LOCAL:
    SALIDA = RAIZ / 'local'
NOMBRE = 'Cerco del Rancho'
COLOR = '#15201A'

APPS = {
    'mapa':   {'titulo': 'Mapa del Cerco',   'scripts': ['/simbolos.js', '/red-mapa.js', '/potreros.js', '/plan.js', '/gps.js', '/fallas.js', '/fallas-mapa.js']},
    'fallas': {'titulo': 'Mantenimiento del Cerco', 'scripts': ['/simbolos.js', '/red-mapa.js', '/potreros.js', '/plan.js', '/gps.js', '/fallas.js', '/fallas-mapa.js']},
    'editor': {'titulo': 'Editor del Cerco', 'scripts': ['/simbolos.js', '/red-mapa.js', '/potreros.js']},
}


def cabeza(titulo, scripts=()):
    return f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="{COLOR}">
<meta name="description" content="{titulo} — mapa y editor del cerco eléctrico del rancho.">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/iconos/icono-192.png" type="image/png">
<link rel="apple-touch-icon" href="/iconos/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Cerco">
<style>:root{{color-scheme:light dark}}body{{margin:0}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
<script src="/config.js"></script>
<script src="/nube.js"></script>
<script src="/cerco.js"></script>
''' + ''.join(f'<script src="{s}"></script>\n' for s in scripts) + '''</head>
<body>
'''


PIE = '''
<script>
if ('serviceWorker' in navigator) {
  const habia = !!navigator.serviceWorker.controller;   // si ya había una versión, avisar cuando llegue la nueva
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (habia && window.Cerco) Cerco.aviso('Hay una versión nueva de la app.', {boton: 'Actualizar', accion: () => location.reload(), arriba: location.pathname.startsWith('/editor')});
  });
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(e => console.warn('SW', e)));
}
</script>
</body>
</html>
'''

INICIO = f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="{COLOR}">
<title>{NOMBRE}</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/iconos/icono-192.png" type="image/png">
<link rel="apple-touch-icon" href="/iconos/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Cerco">
<style>
:root{{--bg:#EEF2EE;--panel:#fff;--fg:#15201A;--muted:#55645A;--rule:#CBD5CC;--accent:#F2B705;--accent-fg:#1D1600;--ico:#E9EFE9;color-scheme:light}}
@media (prefers-color-scheme:dark){{:root{{--bg:#0F1311;--panel:#1A201C;--fg:#EEF2EC;--muted:#A3AFA6;--rule:#35403A;--accent:#FFC93C;--accent-fg:#1B1503;--ico:#242C27;color-scheme:dark}}}}
*{{box-sizing:border-box}}
html,body{{height:100%}}
body{{margin:0;min-height:100dvh;background:var(--bg);color:var(--fg);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;align-items:center;
  padding:max(20px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom))}}
.cab,main,.pie{{width:100%;max-width:460px}}
.cab{{display:flex;align-items:center;gap:12px;padding:4px 2px 0}}
.cab img{{width:48px;height:48px;border-radius:12px;flex:none}}
.cab h1{{margin:0;font-size:24px;line-height:1.15}}
.cab p{{margin:2px 0 0;color:var(--muted);font-size:14px}}
main{{flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:20px 0}}
a.op{{display:flex;align-items:center;gap:14px;padding:16px;border-radius:16px;background:var(--panel);border:1px solid var(--rule);color:inherit;text-decoration:none;min-height:84px}}
a.op:active{{transform:scale(.985)}}
a.op:focus-visible{{outline:3px solid var(--accent);outline-offset:3px}}
a.op .ic{{flex:none;width:48px;height:48px;border-radius:12px;display:grid;place-items:center;background:var(--ico)}}
a.op .ic svg{{width:26px;height:26px}}
a.op .tx{{flex:1;min-width:0}}
a.op strong{{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:19px}}
a.op span{{display:block;color:var(--muted);font-size:14px}}
a.op .fl{{flex:none;color:var(--muted);font-size:22px}}
a.mapa{{position:relative;overflow:hidden;flex-direction:column;align-items:stretch;justify-content:flex-end;gap:0;padding:0;flex:1 1 auto;min-height:220px;max-height:440px;
  border:0;background:#1d2a20 url(/datos/rancho.jpg) center/cover no-repeat}}
a.mapa::before{{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 35%,rgba(0,0,0,.55) 100%)}}
a.mapa .bar{{position:relative;display:flex;align-items:center;gap:12px;margin:12px;padding:14px 16px;border-radius:12px;background:var(--accent);color:var(--accent-fg)}}
a.mapa .bar span{{color:inherit;opacity:.8}}
a.mapa .bar .fl{{color:inherit}}
.badge{{font:700 13px/1 system-ui,sans-serif;padding:5px 9px;border-radius:99px;background:#D3261E;color:#fff}}
.pie{{color:var(--muted);font-size:13px;text-align:center;padding-top:4px}}
.pie p{{margin:0}}
@media (min-height:760px){{main{{gap:14px}} a.op:not(.mapa){{min-height:92px}}}}
</style>
<script src="/config.js"></script>
<script src="/nube.js"></script>
<script src="/fallas.js"></script>
</head>
<body>
<header class="cab">
  <img src="/iconos/icono-192.png" alt="">
  <div><h1>{NOMBRE}</h1><p id="hola">¿Qué quieres hacer?</p></div>
</header>
<main>
  <a class="op mapa" href="/mapa/"><div class="bar"><div class="tx"><strong>Ver el mapa</strong><span>Circuitos, switches y potreros.</span></div><b class="fl" aria-hidden="true">›</b></div></a>
  <a class="op" href="/fallas/"><div class="ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#D3261E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg></div><div class="tx"><strong>Mantenimiento <b class="badge" id="n-fallas" hidden></b></strong><span>Fallas, mediciones del voltímetro y el plan.</span></div><b class="fl" aria-hidden="true">›</b></a>
  <a class="op" href="/editor/"><div class="ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></div><div class="tx"><strong>Editar el cerco</strong><span>Mover tramos, puertas, energizadores y potreros.</span></div><b class="fl" aria-hidden="true">›</b></a>
</main>
<footer class="pie"><p id="instalar"></p></footer>
<script>
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ya = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const t = document.getElementById('instalar');
const h = new Date().getHours();
document.getElementById('hola').textContent = (h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches') + '. ¿Qué quieres hacer?';
if (!ya) t.textContent = ios
  ? 'Para instalarla: en Safari toca Compartir y luego "Agregar a pantalla de inicio".'
  : 'Para instalarla: en Chrome abre el menú ⋮ y toca "Instalar app".';
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {{}}));
if (window.Fallas) Fallas.alCambiar(s => {{
  const n = s.fallas.filter(f => f.estado !== 'reparada').length, b = document.getElementById('n-fallas');
  b.hidden = !n; b.textContent = n + (n === 1 ? ' pendiente' : ' pendientes');
}});
</script>
</body>
</html>
'''

# Cloudflare Pages lee este archivo para poner cabeceras HTTP.
HEADERS = '''/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=(self)

/sw.js
  Cache-Control: no-cache

/manifest.webmanifest
  Content-Type: application/manifest+json
  Cache-Control: no-cache

/*.html
  Cache-Control: no-cache

/config.js
  Cache-Control: no-cache

/nube.js
  Cache-Control: no-cache

/cerco.js
  Cache-Control: no-cache

/red-mapa.js
  Cache-Control: no-cache

/simbolos.js
  Cache-Control: no-cache

/fallas.js
  Cache-Control: no-cache

/fallas-mapa.js
  Cache-Control: no-cache

/potreros.js
  Cache-Control: no-cache

/plan.js
  Cache-Control: no-cache

/gps.js
  Cache-Control: no-cache

/datos/cerco.json
  Cache-Control: no-cache
'''

SW = '''// Service worker: la app abre al instante y funciona sin señal en el campo.
// Todo sale primero de lo guardado en el teléfono. Las páginas y el cerco se actualizan por detrás para la próxima vez;
// la búsqueda de cambios del cerco (?fresco) va directo a internet. Una versión nueva de la app se instala sola y avisa.
const VERSION = '__VERSION__';
const CACHE = 'cerco-' + VERSION;
const PRECARGA = __PRECARGA__;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECARGA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('cerco-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fuente = /(^|\\.)(fonts\\.googleapis\\.com|fonts\\.gstatic\\.com|cdn\\.jsdelivr\\.net)$/.test(url.hostname);
  if (url.origin !== location.origin && !fuente) return;  // p. ej. Supabase: siempre en vivo

  const guardar = (clave, r) => { if (r && r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(clave, copia)); } return r; };
  if (url.pathname === '/datos/cerco.json' && url.searchParams.has('fresco')) {   // buscar cambios: directo a internet
    e.respondWith(fetch(req).then(r => guardar('/datos/cerco.json', r)));
    return;
  }
  if (req.mode === 'navigate' || req.destination === 'document' || url.pathname === '/datos/cerco.json') {
    const red = fetch(req).then(r => guardar(req, r));   // por detrás, para la próxima vez
    e.waitUntil(red.catch(() => {}));
    e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || red.catch(() => caches.match('/'))));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
    return res;
  })));
});
'''


def iconos(dest):
    from PIL import Image, ImageDraw
    dest.mkdir(parents=True, exist_ok=True)

    def dibujar(tam, margen, fondo=COLOR):
        # Fondo oscuro, rayo ámbar y dos postes con alambre: "cerco eléctrico".
        im = Image.new('RGBA', (tam, tam), fondo)
        d = ImageDraw.Draw(im)
        s = lambda v: margen + v * (tam - 2 * margen)
        ancho = max(2, round(tam * 0.035))
        for x in (0.14, 0.86):
            d.rounded_rectangle([s(x - 0.04), s(0.30), s(x + 0.04), s(0.92)], radius=ancho, fill='#C9D3CB')
        for y in (0.46, 0.66, 0.84):
            d.line([s(0.14), s(y), s(0.86), s(y)], fill='#8FA396', width=ancho)
        d.polygon([(s(0.58), s(0.06)), (s(0.30), s(0.56)), (s(0.48), s(0.56)),
                   (s(0.40), s(0.96)), (s(0.72), s(0.42)), (s(0.53), s(0.42))], fill='#F2B705')
        return im

    for tam in (192, 512):
        dibujar(tam, round(tam * 0.06)).save(dest / f'icono-{tam}.png')
        dibujar(tam, round(tam * 0.18)).save(dest / f'icono-maskable-{tam}.png')
    dibujar(180, 14).convert('RGB').save(dest / 'apple-touch-icon.png')
    dibujar(512, 0, (0, 0, 0, 0)).save(dest / 'logo.png')   # el logo solo, para la pantalla de inicio
    splash_ios(dest / 'arranque', lambda t: dibujar(t, 0, (0, 0, 0, 0)))


# Pantallas de arranque de iPhone/iPad (iOS no las arma solo): (ancho, alto CSS, densidad)
IOS = [(320, 568, 2), (375, 667, 2), (414, 736, 3), (375, 812, 3), (414, 896, 2), (414, 896, 3), (390, 844, 3), (428, 926, 3),
       (393, 852, 3), (430, 932, 3), (402, 874, 3), (440, 956, 3), (744, 1133, 2), (768, 1024, 2), (810, 1080, 2), (820, 1180, 2),
       (834, 1112, 2), (834, 1194, 2), (1024, 1366, 2)]


def pantallas_ios():
    for w, h, k in IOS:
        for orient in ('portrait', 'landscape'):
            if orient == 'landscape' and w < 700:
                continue   # los iPhone se usan de pie; las tabletas en las dos posiciones
            yield w, h, k, orient


def splash_ios(dest, logo):
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    dest.mkdir(parents=True, exist_ok=True)
    try:
        ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 10)
        letra = lambda t: ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', t)
    except OSError:
        letra = None
    for w, h, k, orient in pantallas_ios():
        W, H = (w * k, h * k) if orient == 'portrait' else (h * k, w * k)
        im = Image.new('RGB', (W, H), COLOR)
        L = round(148 * k)   # mismo tamaño que la pantalla de inicio dentro de la app
        cx, cy = W // 2, H // 2 - round(24 * k)
        brillo = Image.new('L', (W, H), 0)
        ImageDraw.Draw(brillo).ellipse([cx - L * .62, cy - L * .62, cx + L * .62, cy + L * .62], fill=90)
        im.paste(Image.new('RGB', (W, H), '#F2B705'), (0, 0), brillo.filter(ImageFilter.GaussianBlur(L * .22)))
        lg = logo(L)
        im.paste(lg, (cx - L // 2, cy - L // 2), lg)
        if letra:
            d = ImageDraw.Draw(im)
            f = letra(round(24 * k))
            d.text((cx - d.textlength(NOMBRE, font=f) / 2, cy + L / 2 + round(14 * k)), NOMBRE, font=f, fill='#EEF2EC')
        im.save(dest / f'{w}x{h}x{k}-{orient[0]}.png', optimize=True)


def enlaces_ios():
    return '\n'.join(f'<link rel="apple-touch-startup-image" media="screen and (device-width: {w}px) and (device-height: {h}px) and '
                     f'(-webkit-device-pixel-ratio: {k}) and (orientation: {o})" href="/iconos/arranque/{w}x{h}x{k}-{o[0]}.png">'
                     for w, h, k, o in pantallas_ios())


# Pantalla de inicio (splash) dentro de la app: el logo con brillo y el nombre. Solo al abrir la app (una vez por sesión),
# no al moverse entre secciones. Se quita sola en ~1 s.
SPLASH_CSS = '''
#cz-splash{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:__COLOR__;transition:opacity .35s ease}
html.cz-sin-splash #cz-splash{display:none}
#cz-splash.fuera{opacity:0;pointer-events:none}
#cz-splash .cz-s{display:grid;justify-items:center;gap:18px;animation:cz-s-in .55s cubic-bezier(.2,.8,.2,1) both}
#cz-splash .cz-l{position:relative;width:148px;height:148px}
#cz-splash .cz-l::before{content:"";position:absolute;inset:-22%;border-radius:50%;background:radial-gradient(circle,rgba(242,183,5,.38),rgba(242,183,5,0) 62%);animation:cz-s-brillo 1.1s ease-in-out infinite alternate}
#cz-splash .cz-l img{position:relative;width:100%;height:100%}
#cz-splash p{margin:0;color:#EEF2EC;font:700 24px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.01em}
@keyframes cz-s-in{from{opacity:0;transform:scale(.94)}}
@keyframes cz-s-brillo{from{opacity:.4;transform:scale(.9)}to{opacity:1;transform:scale(1.05)}}
@media (prefers-reduced-motion:reduce){#cz-splash .cz-s,#cz-splash .cz-l::before{animation:none}}
'''.replace('__COLOR__', COLOR)
SPLASH_JS = '''
(function () {
  var h = document.documentElement, ver = true;
  try { if (sessionStorage.getItem('cerco-splash')) ver = false; else sessionStorage.setItem('cerco-splash', '1'); } catch (e) {}
  if (!ver) { h.classList.add('cz-sin-splash'); return; }
  var t0 = Date.now();
  function quitar() {
    var s = document.getElementById('cz-splash'); if (!s) return;
    setTimeout(function () { s.classList.add('fuera'); setTimeout(function () { s.remove(); }, 400); }, Math.max(0, 1000 - (Date.now() - t0)));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', quitar); else quitar();
})();
'''


def con_splash(html):
    assert html.count('</head>') == 1 and html.count('<body>') == 1
    cabeza_extra = '<style>' + SPLASH_CSS + '</style>\n<script>' + SPLASH_JS + '</script>\n' + enlaces_ios() + '\n'
    cuerpo = ('<div id="cz-splash" aria-hidden="true"><div class="cz-s"><div class="cz-l"><img src="/iconos/logo.png" alt=""></div>'
              '<p>' + NOMBRE + '</p></div></div>\n')
    return html.replace('</head>', cabeza_extra + '</head>').replace('<body>', '<body>\n' + cuerpo)


def main():
    from construir import paginas, cerco_de_la_nube
    anterior = RAIZ / 'publicar' / 'datos' / 'cerco.json'
    if LOCAL and (RAIZ / 'local-cerco.json').exists():   # para probar con otro cerco (no se sube)
        anterior = RAIZ / 'local-cerco.json'
    cerco = (None if LOCAL else cerco_de_la_nube()) or (json.loads(anterior.read_text(encoding='utf-8')) if anterior.exists() else None)
    if not cerco:
        raise SystemExit('No hay cerco: ni en la nube ni en una publicación anterior.')
    if SALIDA.exists():
        shutil.rmtree(SALIDA)
    SALIDA.mkdir()
    archivos = ['/', '/manifest.webmanifest']

    # lo que comparten todas las secciones: una sola copia de cada cosa
    (SALIDA / 'datos').mkdir()
    (SALIDA / 'datos' / 'cerco.json').write_text(json.dumps(cerco, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    shutil.copy2(RAIZ / 'fuente' / 'rancho.jpg', SALIDA / 'datos' / 'rancho.jpg')
    for js in ('cerco.js', 'nube.js', 'fallas.js', 'potreros.js', 'plan.js', 'gps.js'):
        shutil.copy2(RAIZ / 'herramientas' / 'web' / js, SALIDA / js)
    for js in ('simbolos.js', 'red-mapa.js', 'fallas-mapa.js'):
        shutil.copy2(RAIZ / 'fuente' / js, SALIDA / js)
    archivos += ['/datos/cerco.json', '/datos/rancho.jpg', '/cerco.js', '/simbolos.js', '/red-mapa.js', '/potreros.js', '/plan.js', '/gps.js', '/fallas.js', '/fallas-mapa.js']

    for app, html in paginas().items():
        cfg = APPS[app]
        (SALIDA / app).mkdir()
        (SALIDA / app / 'index.html').write_text(con_splash(cabeza(cfg['titulo'], cfg['scripts']) + html + PIE), encoding='utf-8')
        archivos.append(f'/{app}/')
    print(f"cerco publicado: {len(cerco['net']['wires'])} alambres")

    (SALIDA / 'index.html').write_text(con_splash(INICIO), encoding='utf-8')
    cfg_ruta = RAIZ / 'config.nube.json'
    cfg = json.loads(cfg_ruta.read_text(encoding='utf-8')) if cfg_ruta.exists() else {}
    if 'service_role' in json.dumps(cfg) or str(cfg.get('clave', '')).startswith('sb_secret_'):
        raise SystemExit('config.nube.json tiene una clave secreta. Usa solo la clave publica (anon / publishable).')
    cfg = {k: cfg[k] for k in ('url', 'clave', 'proyecto') if cfg.get(k)}
    if LOCAL:
        cfg = {}   # prueba local: sin nube
    (SALIDA / 'config.js').write_text('window.CERCO_NUBE = ' + json.dumps(cfg) + ';\n', encoding='utf-8')
    archivos += ['/config.js', '/nube.js']
    iconos(SALIDA / 'iconos')
    archivos += [f'/iconos/{p.name}' for p in sorted((SALIDA / 'iconos').iterdir()) if p.is_file()]   # las de arranque de iOS no se precargan

    manifest = {
        'name': NOMBRE, 'short_name': 'Cerco', 'lang': 'es',
        'description': 'Mapa y editor del cerco eléctrico del rancho.',
        'id': '/', 'start_url': '/', 'scope': '/', 'display': 'standalone',
        'orientation': 'any', 'background_color': COLOR, 'theme_color': COLOR,
        'icons': [
            {'src': '/iconos/icono-192.png', 'sizes': '192x192', 'type': 'image/png'},
            {'src': '/iconos/icono-512.png', 'sizes': '512x512', 'type': 'image/png'},
            {'src': '/iconos/icono-maskable-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'maskable'},
            {'src': '/iconos/icono-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
        ],
        'shortcuts': [
            {'name': 'Ver el mapa', 'url': '/mapa/'},
            {'name': 'Fallas', 'url': '/fallas/'},
            {'name': 'Editar el cerco', 'url': '/editor/'},
        ],
    }
    (SALIDA / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    (SALIDA / '_headers').write_text(HEADERS, encoding='utf-8')

    # La versión cambia cuando cambia cualquier archivo publicado: así el celular baja la nueva.
    h = hashlib.sha256()
    for p in sorted(SALIDA.rglob('*')):
        if p.is_file():
            h.update(p.relative_to(SALIDA).as_posix().encode()); h.update(p.read_bytes())
    sw = SW.replace('__VERSION__', h.hexdigest()[:12]).replace('__PRECARGA__', json.dumps(archivos))
    (SALIDA / 'sw.js').write_text(sw, encoding='utf-8')
    if LOCAL:   # en la prueba local nada se guarda en caché: siempre se ve lo último
        (SALIDA / 'sw.js').write_text("self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));\n", encoding='utf-8')

    total = sum(p.stat().st_size for p in SALIDA.rglob('*') if p.is_file())
    if LOCAL:   # prueba local: que el navegador no use una copia vieja de los scripts
        import re, time
        v = str(int(time.time()))
        for f in SALIDA.rglob('index.html'):
            f.write_text(re.sub(r'(src="/[\w.-]+\.js)"', r'\1?v=' + v + '"', f.read_text(encoding='utf-8')), encoding='utf-8')
    print(f'{SALIDA.name}/ listo: {len(archivos)} recursos precargados, {total/1024:.0f} KB en total, nube ' + ('configurada' if cfg.get('url') else 'SIN configurar (solo telefono)'))


if __name__ == '__main__':
    main()
