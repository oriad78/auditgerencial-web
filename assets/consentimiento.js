/* ═══════════════════════════════════════════════════════════════════════════
   CONSENTIMIENTO DE COOKIES Y ALMACENAMIENTO — auditgerencial.com
   ───────────────────────────────────────────────────────────────────────────
   Por qué está escrito así:

   Hoy este sitio NO instala cookies. Ni propias ni de terceros: no hay Google
   Analytics, ni píxeles de redes, ni publicidad. Lo único que se guarda es la
   decisión que tomes aquí, en el propio navegador.

   Por eso el aviso NO es un muro que bloquea la página ni pide "aceptar
   cookies de publicidad" que no existen. Declarar categorías que no se usan es
   falso y, ante la SIC, es exactamente igual de sancionable que no informar.

   Lo que sí hace este archivo es dejar el mecanismo montado y funcionando: el
   día que se agregue analítica o remarketing, esos scripts NO se cargarán hasta
   que el visitante lo autorice. Se consultan así:

       if (window.auditgerencialConsent.permite('analiticas')) { ...cargar el script... }

   o esperando el evento, por si el visitante decide después:

       window.addEventListener('auditgerencial:consentimiento', function (e) {
         if (e.detail.analiticas) { ...cargar... }
       });
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CLAVE = 'auditgerencial_consentimiento';
  // Si cambian las categorías o la política, se sube la versión y se vuelve a
  // preguntar. Un consentimiento dado para otras condiciones no vale para estas.
  // ── Analítica (Google Analytics 4) ──────────────────────────────────────
  // Apagada mientras ANALITICA_ID esté vacío. Para encenderla basta poner el
  // código «G-…» de la propiedad: el aviso pasa a preguntar, la versión sube
  // (a todos se les vuelve a preguntar) y el guion de Google SOLO se carga a
  // quien marque «Analíticas». Recuerde actualizar la política al encenderla.
  var ANALITICA_ID = 'G-43QN23W71Q';
  var CON_ANALITICA = /^G-[A-Z0-9]+$/.test(ANALITICA_ID);
  var VERSION = CON_ANALITICA ? 2 : 1;
  // Ruta a la política relativa a la página (las publicaciones están en una subcarpeta).
  var POLITICA = (document.currentScript && document.currentScript.getAttribute('src').indexOf('../') === 0 ? '../' : '') + 'tratamiento-de-datos.html';

  var CATEGORIAS = [
    {
      id: 'necesarias',
      titulo: 'Necesarias',
      obligatoria: true,
      texto: 'Permiten que el sitio funcione: hoy solo guardan esta misma decisión ' +
             'en su navegador. No se pueden desactivar.',
      enUso: true
    },
    {
      id: 'analiticas',
      titulo: 'Analíticas',
      obligatoria: false,
      texto: CON_ANALITICA
        ? 'Usamos Google Analytics para saber cuántas personas visitan el sitio, qué páginas leen ' +
          'y de dónde llegan, siempre de forma agregada. Google guarda cookies («_ga») hasta por ' +
          'dos años. Solo se activan si usted lo acepta.'
        : 'Servirían para saber qué páginas se visitan más y mejorar el sitio, siempre de forma agregada.',
      enUso: CON_ANALITICA
    },
    {
      id: 'marketing',
      titulo: 'Publicidad',
      obligatoria: false,
      texto: 'Servirían para mostrarle anuncios de Auditgerencial en otros sitios.',
      enUso: false
    }
  ];

  // ── Guardar y leer la decisión ────────────────────────────────────────────
  function leer() {
    try {
      var d = JSON.parse(localStorage.getItem(CLAVE));
      if (!d || d.version !== VERSION) return null;   // versión vieja: preguntar de nuevo
      return d;
    } catch (e) { return null; }
  }

  function cargarAnalitica() {
    if (!CON_ANALITICA || window.__analiticaCargada) return;
    window.__analiticaCargada = true;
    window['ga-disable-' + ANALITICA_ID] = false;
    var g = document.createElement('script');
    g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + ANALITICA_ID;
    document.head.appendChild(g);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ANALITICA_ID);
  }
  function quitarAnalitica() {
    if (!CON_ANALITICA) return;
    window['ga-disable-' + ANALITICA_ID] = true;
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (n.indexOf('_ga') === 0) {
        var dom = location.hostname.replace(/^www\./, '');
        document.cookie = n + '=; Max-Age=0; path=/';
        document.cookie = n + '=; Max-Age=0; path=/; domain=.' + dom;
      }
    });
  }

  function guardar(elecciones, comoDecidio) {
    var d = {
      version: VERSION,
      fecha: new Date().toISOString(),
      como: comoDecidio,              // 'aceptar-todo' | 'solo-necesarias' | 'personalizado'
      necesarias: true,               // siempre
      analiticas: !!elecciones.analiticas,
      marketing: !!elecciones.marketing
    };
    try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { /* modo privado */ }
    if (d.analiticas) cargarAnalitica(); else quitarAnalitica();
    window.dispatchEvent(new CustomEvent('auditgerencial:consentimiento', { detail: d }));
    return d;
  }

  // ── API pública ───────────────────────────────────────────────────────────
  window.auditgerencialConsent = {
    permite: function (categoria) {
      if (categoria === 'necesarias') return true;
      var d = leer();
      return !!(d && d[categoria]);
    },
    decision: leer,
    abrirPreferencias: function () { panel(); }
  };

  // ── Aviso discreto de primera visita ──────────────────────────────────────
  function aviso() {
    if (document.querySelector('.vk-aviso')) return;

    var caja = document.createElement('div');
    caja.className = 'vk-aviso';
    caja.setAttribute('role', 'region');
    caja.setAttribute('aria-label', 'Aviso sobre cookies');
    caja.innerHTML =
      '<div class="vk-aviso-in">' +
        '<div class="vk-aviso-txt">' +
          '<b>Cookies y datos</b>' +
          (CON_ANALITICA
            ? '<p>Usamos las cookies necesarias para que el sitio funcione y, solo si usted lo acepta, ' +
              'cookies de analítica para saber qué páginas se visitan. No usamos publicidad. ' +
              'Más detalle en nuestra <a href="' + POLITICA + '">Política de Tratamiento de Datos</a>.</p>'
            : '<p>Hoy este sitio solo usa el almacenamiento necesario para funcionar; ' +
                        'no tenemos analítica ni publicidad. Puede revisar el detalle o ' +
                        'consultar nuestra <a href="' + POLITICA + '">Política de Tratamiento de Datos</a>.</p>') +
        '</div>' +
        '<div class="vk-aviso-btns">' +
          '<button type="button" class="vk-btn vk-btn-ghost" data-vk="preferencias">Ver detalle</button>' +
          (CON_ANALITICA
            ? '<button type="button" class="vk-btn vk-btn-ghost" data-vk="entendido">Solo las necesarias</button>' +
              '<button type="button" class="vk-btn vk-btn-solid" data-vk="aceptar">Aceptar analítica</button>'
            : '<button type="button" class="vk-btn vk-btn-solid" data-vk="entendido">Entendido</button>') +
        '</div>' +
      '</div>';
    document.body.appendChild(caja);
    requestAnimationFrame(function () { caja.classList.add('vk-visible'); });

    var aceptar = caja.querySelector('[data-vk="aceptar"]');
    if (aceptar) aceptar.addEventListener('click', function () {
      guardar({ analiticas: true, marketing: false }, 'aceptar-analitica');
      cerrar(caja);
    });
    caja.querySelector('[data-vk="entendido"]').addEventListener('click', function () {
      guardar({ analiticas: false, marketing: false }, 'solo-necesarias');
      cerrar(caja);
    });
    caja.querySelector('[data-vk="preferencias"]').addEventListener('click', function () {
      cerrar(caja);
      panel();
    });
  }

  function cerrar(el) {
    el.classList.remove('vk-visible');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
  }

  // ── Panel de preferencias ─────────────────────────────────────────────────
  function panel() {
    if (document.querySelector('.vk-modal')) return;
    var actual = leer() || { analiticas: false, marketing: false };

    var filas = CATEGORIAS.map(function (c) {
      var marcado = c.obligatoria ? 'checked disabled' : (actual[c.id] ? 'checked' : '');
      var etiqueta = c.obligatoria
        ? '<span class="vk-chip vk-chip-fija">Siempre activas</span>'
        : (c.enUso ? '' : '<span class="vk-chip">No utilizadas hoy</span>');
      return '' +
        '<div class="vk-cat">' +
          '<div class="vk-cat-head">' +
            '<label class="vk-switch">' +
              '<input type="checkbox" data-cat="' + c.id + '" ' + marcado + '>' +
              '<span>' + c.titulo + '</span>' +
            '</label>' +
            etiqueta +
          '</div>' +
          '<p>' + c.texto + '</p>' +
        '</div>';
    }).join('');

    var fondo = document.createElement('div');
    fondo.className = 'vk-modal';
    fondo.innerHTML =
      '<div class="vk-modal-caja" role="dialog" aria-modal="true" aria-labelledby="vk-tit">' +
        '<div class="vk-modal-head">' +
          '<h3 id="vk-tit">Preferencias de cookies</h3>' +
          '<button type="button" class="vk-x" data-vk="cerrar" aria-label="Cerrar">&times;</button>' +
        '</div>' +
        '<div class="vk-modal-cuerpo">' +
          (CON_ANALITICA
            ? '<p class="vk-intro">Le contamos exactamente qué guardamos. Usamos analítica solo si ' +
              'usted la acepta. <b>No usamos cookies de publicidad</b>: las dejamos listadas para que, si ' +
              'algún día las incorporamos, no se activen sin su permiso.</p>'
            : '<p class="vk-intro">Le contamos exactamente qué guardamos. <b>Hoy no usamos ' +
                        'cookies de analítica ni de publicidad</b>: las dejamos listadas para que, si ' +
                        'algún día las incorporamos, no se activen sin su permiso.</p>') +
          filas +
          '<p class="vk-pie">Puede cambiar esta decisión cuando quiera desde ' +
          '«Preferencias de cookies», al final de cualquier página. ' +
          'Más detalle en la <a href="' + POLITICA + '">Política de Tratamiento de Datos</a>.</p>' +
        '</div>' +
        '<div class="vk-modal-pie">' +
          '<button type="button" class="vk-btn vk-btn-ghost" data-vk="solo">Solo las necesarias</button>' +
          '<button type="button" class="vk-btn vk-btn-solid" data-vk="guardar">Guardar mi elección</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(fondo);
    requestAnimationFrame(function () { fondo.classList.add('vk-visible'); });

    function cerrarPanel() { cerrar(fondo); }

    fondo.querySelector('[data-vk="cerrar"]').addEventListener('click', cerrarPanel);
    fondo.addEventListener('mousedown', function (e) { if (e.target === fondo) cerrarPanel(); });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { cerrarPanel(); document.removeEventListener('keydown', esc); }
    });

    fondo.querySelector('[data-vk="solo"]').addEventListener('click', function () {
      guardar({ analiticas: false, marketing: false }, 'solo-necesarias');
      cerrarPanel();
    });
    fondo.querySelector('[data-vk="guardar"]').addEventListener('click', function () {
      var elec = {};
      fondo.querySelectorAll('[data-cat]').forEach(function (i) {
        if (!i.disabled) elec[i.getAttribute('data-cat')] = i.checked;
      });
      guardar(elec, 'personalizado');
      cerrarPanel();
    });
  }

  // ── Enlace "Preferencias de cookies" en el pie ────────────────────────────
  function enlacePie() {
    document.querySelectorAll('.pie-legal').forEach(function (pie) {
      if (pie.querySelector('[data-vk="pie"]')) return;
      var a = document.createElement('a');
      a.href = '#';
      a.setAttribute('data-vk', 'pie');
      a.className = 'vk-pie-enlace';
      a.textContent = 'Preferencias de cookies';
      a.addEventListener('click', function (e) { e.preventDefault(); panel(); });
      var p = document.createElement('p'); p.appendChild(a); pie.appendChild(p);
    });
  }

  // ── Arranque ──────────────────────────────────────────────────────────────
  function iniciar() {
    enlacePie();
    if (window.auditgerencialConsent.permite('analiticas')) cargarAnalitica();
    if (!leer()) setTimeout(aviso, 900);   // deja ver la página antes de hablarle
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
