/* ═══════════════════════════════════════════════════════════════════════════
   SALUDO DE FIN DE AÑO — auditgerencial.com
   ───────────────────────────────────────────────────────────────────────────
   Pedido del dueño (23-dic-2026): un saludo de Navidad y año nuevo cuando la
   persona entra a la página, corto y que se cierre con una equis.

   Cómo se porta:
   · Sale solo entre DESDE y HASTA (fecha de Colombia). Fuera de esas fechas
     este archivo no hace nada: se puede borrar con calma en enero, junto con
     el bloque que lo carga al final de assets/sitio.js.
   · Hasta el 25-dic dice «Feliz Navidad y próspero 2027»; desde el 26-dic,
     «Feliz y próspero 2027». Así no queda un «Feliz Navidad» el 3 de enero.
   · Sale una vez por visita (no en cada página) y se va solo a los 12
     segundos. Quien lo cierra con la equis no vuelve a ver ese mismo saludo.
   · Solo guarda en el navegador esas dos marcas; no mide ni envía nada.
   · Para verlo en cualquier fecha: agregar ?saludo=navidad o ?saludo=anio
     a la dirección de la página.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var DESDE = '2026-12-23';
  var HASTA = '2027-01-06';
  var CAMBIO = '2026-12-26';          // desde este día, el saludo de año nuevo
  var SEGUNDOS = 12;
  var CLAVE = 'auditgerencial_saludo_2026';

  var TEXTOS = {
    navidad: {
      titulo: 'Feliz Navidad y próspero 2027',
      texto: 'Gracias por su confianza durante este año. Les deseamos unas fiestas en paz y un 2027 de buenos resultados.'
    },
    anio: {
      titulo: 'Feliz y próspero 2027',
      texto: 'Gracias por su confianza en 2026. Que este nuevo año les traiga buenos resultados.'
    }
  };
  var FIRMA = 'Auditgerencial S.A.S.';

  // Fecha de hoy en Colombia (UTC−5, sin horario de verano), como AAAA-MM-DD.
  function hoyColombia() {
    return new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function guardado(almacen, clave) {
    try { return window[almacen].getItem(clave); } catch (e) { return null; }
  }
  function guardar(almacen, clave, valor) {
    try { window[almacen].setItem(clave, valor); } catch (e) { /* modo privado */ }
  }

  var forzado = null;
  try {
    forzado = new URLSearchParams(window.location.search).get('saludo');
    if (forzado !== 'navidad' && forzado !== 'anio') forzado = null;
  } catch (e) { forzado = null; }

  var hoy = hoyColombia();
  var cual = forzado || (hoy < CAMBIO ? 'navidad' : 'anio');
  if (!forzado) {
    if (hoy < DESDE || hoy > HASTA) return;                       // fuera de fechas
    if (guardado('localStorage', CLAVE + '_cerrado') === cual) return;   // ya lo cerró
    if (guardado('sessionStorage', CLAVE + '_visto') === cual) return;   // ya salió en esta visita
  }

  var ESTILO =
    '.sfa{position:fixed;z-index:9700;right:22px;top:84px;width:380px;max-width:calc(100vw - 24px);' +
      'background:#FFFFFF;color:#454D57;border:1px solid #E2E5E8;border-radius:8px;' +
      'box-shadow:0 14px 40px rgba(74,55,0,.16);padding:18px 44px 16px 18px;' +
      'display:flex;gap:14px;align-items:flex-start;' +
      'opacity:0;transform:translateY(-10px);transition:opacity .35s ease,transform .35s ease;' +
      'font-family:"Inter",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;line-height:1.5}' +
    '.sfa.sfa-visible{opacity:1;transform:translateY(0)}' +
    '.sfa svg.sfa-estrella{width:26px;height:26px;flex:none;margin-top:2px;fill:#DC6900}' +
    '.sfa-titulo{font-family:"Charis SIL","Bitstream Charter",Georgia,serif;font-size:19px;font-weight:700;line-height:1.25;' +
      'color:#4A3700;margin:0 0 5px;letter-spacing:0}' +
    '.sfa-texto{font-size:13.5px;margin:0;color:#454D57}' +
    '.sfa-firma{font-size:12px;margin:8px 0 0;color:#7F6000;font-weight:700;letter-spacing:.02em}' +
    '.sfa-x{position:absolute;top:6px;right:8px;width:34px;height:34px;background:none;border:0;' +
      'font-size:24px;line-height:1;cursor:pointer;color:#7F6000;border-radius:6px;font-family:inherit}' +
    '.sfa-x:hover,.sfa-x:focus-visible{color:#4A3700}' +
    '.sfa-x:focus-visible{outline:2px solid #DC6900;outline-offset:1px}' +
    '@media (max-width:640px){.sfa{left:12px;right:12px;width:auto;max-width:none}}' +
    '@media (prefers-reduced-motion:reduce){.sfa{transition:none;transform:none}}' +
    '@media print{.sfa{display:none}}';

  function mostrar() {
    if (document.querySelector('.sfa')) return;
    var t = TEXTOS[cual];

    var estilo = document.createElement('style');
    estilo.textContent = ESTILO;
    document.head.appendChild(estilo);

    var caja = document.createElement('div');
    caja.className = 'sfa';
    caja.setAttribute('role', 'status');
    caja.setAttribute('aria-live', 'polite');
    caja.innerHTML =
      '<svg class="sfa-estrella" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M12 1.5l2.3 7.2 7.2 2.3-7.2 2.3L12 20.5l-2.3-7.2L2.5 11l7.2-2.3z"/>' +
        '<path d="M19.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" opacity=".7"/>' +
      '</svg>' +
      '<div>' +
        '<p class="sfa-titulo"></p>' +
        '<p class="sfa-texto"></p>' +
        '<p class="sfa-firma"></p>' +
      '</div>' +
      '<button type="button" class="sfa-x" aria-label="Cerrar el saludo">&times;</button>';
    caja.querySelector('.sfa-titulo').textContent = t.titulo;
    caja.querySelector('.sfa-texto').textContent = t.texto;
    caja.querySelector('.sfa-firma').textContent = FIRMA;

    // Debajo del encabezado fijo, mida lo que mida en cada pantalla.
    var cab = document.querySelector('.encabezado');
    if (cab) {
      var abajo = cab.getBoundingClientRect().bottom;
      caja.style.top = Math.max(12, Math.round(abajo) + 12) + 'px';
    }

    document.body.appendChild(caja);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { caja.classList.add('sfa-visible'); });
    });
    if (!forzado) guardar('sessionStorage', CLAVE + '_visto', cual);

    var reloj = null;
    function quitar() {
      if (reloj) { clearTimeout(reloj); reloj = null; }
      document.removeEventListener('keydown', tecla);
      caja.classList.remove('sfa-visible');
      setTimeout(function () { if (caja.parentNode) caja.parentNode.removeChild(caja); }, 380);
    }
    function programar() {
      if (reloj) clearTimeout(reloj);
      reloj = setTimeout(quitar, SEGUNDOS * 1000);
    }
    function pausar() { if (reloj) { clearTimeout(reloj); reloj = null; } }
    function tecla(e) { if (e.key === 'Escape') cerrarDelTodo(); }
    function cerrarDelTodo() {
      if (!forzado) guardar('localStorage', CLAVE + '_cerrado', cual);
      quitar();
    }

    caja.querySelector('.sfa-x').addEventListener('click', cerrarDelTodo);
    document.addEventListener('keydown', tecla);
    // Mientras lo está leyendo (ratón encima o foco dentro) no se va.
    caja.addEventListener('mouseenter', pausar);
    caja.addEventListener('mouseleave', programar);
    caja.addEventListener('focusin', pausar);
    caja.addEventListener('focusout', programar);
    programar();
  }

  function iniciar() { setTimeout(mostrar, 700); }   // deja ver la página primero
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
