// Conecta el mapa y el editor con Supabase.
//
// El mapa y el editor ya saben guardar en una "base compartida" a través de window.claude.use('db')
// (la interfaz de Artifacts de Claude). Este archivo ofrece esa misma interfaz, pero con Supabase.
// Sin configuración (config.js vacío) no hace nada y la app guarda en el teléfono.
// POR AHORA SIN INICIO DE SESIÓN (pruebas, un solo rancho): se conecta con la clave pública.
// Ver supabase/migrations/20261222000000_sin_sesion.sql. Para volver a pedir sesión, ver el historial de git de este archivo.
(() => {
  'use strict';
  const cfg = window.CERCO_NUBE || {};
  const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
  const configurada = !!(cfg.url && cfg.clave);

  let cliente = null;
  function cargarLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = LIB; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar Supabase'));
      document.head.appendChild(s);
      setTimeout(() => mal(new Error('Supabase tardó demasiado')), 6000);
    });
  }
  async function obtenerCliente() {
    if (!configurada) return null;
    if (!cliente) {
      await cargarLib();
      cliente = window.supabase.createClient(cfg.url, cfg.clave, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cerco-sesion' },
      });
    }
    return cliente;
  }

  async function proyectoDe(sb) {
    if (cfg.proyecto) return cfg.proyecto;
    const guardado = localStorage.getItem('cerco-proyecto');
    if (guardado) return guardado;
    const { data, error } = await sb.from('proyectos').select('id').order('creado_en').limit(1).maybeSingle();   // un solo rancho
    if (error) throw error;
    if (!data) throw new Error('No hay ningún rancho en la base todavía.');
    try { localStorage.setItem('cerco-proyecto', data.id); } catch (e) {}
    return data.id;
  }

  const nuevoId = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function crearDb(sb, pid) {
    const tabla = () => sb.from('documentos');
    const doc = ruta => {
      const [coleccion, docId] = ruta.split('/');
      const filtro = q => q.eq('proyecto_id', pid).eq('coleccion', coleccion).eq('doc_id', docId);
      return {
        async get() {
          const { data, error } = await filtro(tabla().select('datos')).maybeSingle();
          if (error) throw error;
          return { exists: !!data, data: () => (data ? data.datos : undefined) };
        },
        async set(datos) {
          const { error } = await tabla().upsert({ proyecto_id: pid, coleccion, doc_id: docId, datos });
          if (error) throw error;
        },
        async delete() {
          const { error } = await filtro(tabla().delete());
          if (error) throw error;
        },
      };
    };
    const collection = coleccion => ({
      async add(datos) { const id = nuevoId(); await doc(coleccion + '/' + id).set(datos); return { id }; },
      onSnapshot(alCambiar, alFallar) {
        let vivo = true;
        const leer = async () => {
          const { data, error } = await tabla().select('doc_id, datos').eq('proyecto_id', pid).eq('coleccion', coleccion);
          if (!vivo) return;
          if (error) { if (alFallar) alFallar(error); return; }
          alCambiar({ metadata: { fromCache: false }, docs: data.map(r => ({ id: r.doc_id, data: () => r.datos })) });
        };
        leer();
        const canal = sb.channel('cerco-' + coleccion + '-' + nuevoId())
          .on('postgres_changes', { event: '*', schema: 'public', table: 'documentos', filter: 'proyecto_id=eq.' + pid },
            p => { const r = p.new && p.new.coleccion ? p.new : p.old; if (!r || r.coleccion === coleccion) leer(); })
          .subscribe();
        const alVolver = () => { if (document.visibilityState === 'visible') leer(); };
        addEventListener('online', leer);
        document.addEventListener('visibilitychange', alVolver);
        return () => { vivo = false; sb.removeChannel(canal); removeEventListener('online', leer); document.removeEventListener('visibilitychange', alVolver); };
      },
    });
    return { doc, collection };
  }

  async function conectar() {
    const sb = await obtenerCliente();
    if (!sb) return null;
    return crearDb(sb, await proyectoDe(sb));
  }

  window.CercoNube = { configurada };

  if (configurada) {
    let promesa = null;
    window.claude = { use: nombre => nombre === 'db' ? (promesa = promesa || conectar().catch(e => { console.warn('Nube:', e.message || e); return null; })) : Promise.resolve(null) };
  }
})();
