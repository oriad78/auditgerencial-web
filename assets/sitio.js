// Auditgerencial: menú, submenú de servicios, pestañas, filas deslizables, filtros y formulario
(function () {
  var boton = document.querySelector('.boton-menu');
  var menu = document.getElementById('menu');
  if (boton && menu) {
    boton.addEventListener('click', function () {
      var abierto = menu.classList.toggle('abierto');
      boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
  }

  // Submenú de servicios (en celulares se abre con el botón de flecha)
  document.querySelectorAll('.abrir-sub').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.closest('.con-sub');
      var abierto = li.classList.toggle('sub-abierto');
      b.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
  });

  // En computador el panel de servicios se abre con clic (no al pasar el mouse) y se cierra
  // con clic afuera o con Esc; así no se cierra al llevar el mouse hacia un servicio.
  var escritorio = window.matchMedia('(min-width: 761px)');
  document.querySelectorAll('.con-sub').forEach(function (li) {
    var enlace = li.querySelector(':scope > a');
    var flecha = li.querySelector('.abrir-sub');
    function poner(abierto) {
      li.classList.toggle('sub-abierto', abierto);
      if (flecha) flecha.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      if (enlace) enlace.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    }
    if (enlace) enlace.addEventListener('click', function (e) {
      if (!escritorio.matches) return;
      e.preventDefault();
      poner(!li.classList.contains('sub-abierto'));
    });
    document.addEventListener('click', function (e) { if (!li.contains(e.target)) poner(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') poner(false); });
  });

  // Artículos: cada subtítulo (h2) se vuelve un tema que el lector escoge; las cifras se resaltan.
  // Se arma solo en cualquier publicación con dos o más subtítulos. Sin JavaScript queda el texto corrido.
  document.querySelectorAll('.articulo').forEach(function (art, numArt) {
    var titulos = Array.prototype.slice.call(art.children).filter(function (n) { return n.tagName === 'H2'; });
    if (titulos.length < 2) return;
    var cifra = /(\d[\d.,]*\s?(?:%|UVT|puntos?|salarios mínimos|SMMLV|millones|años|meses|días))/g;
    var marco = document.createElement('div'); marco.className = 'temas';
    var barra = document.createElement('div'); barra.className = 'temas-barra'; barra.setAttribute('role', 'tablist');
    barra.setAttribute('aria-label', 'Temas del artículo');
    marco.appendChild(barra);
    art.insertBefore(marco, titulos[0]);
    var botones = [], paneles = [];
    titulos.forEach(function (h, i) {
      var panel = document.createElement('section'); panel.className = 'tema';
      panel.id = 'tema-' + numArt + '-' + i; panel.setAttribute('role', 'tabpanel'); panel.tabIndex = 0;
      var sig = h.nextSibling; panel.appendChild(h);
      while (sig && !(sig.tagName === 'H2') && !(sig.classList && sig.classList.contains('nota'))) {
        var otro = sig.nextSibling; panel.appendChild(sig); sig = otro;
      }
      // Resalta las cifras del texto, también en párrafos que traen negrillas o enlaces.
      panel.querySelectorAll('li, p').forEach(function (el) {
        Array.prototype.slice.call(el.childNodes).forEach(function (nodo) {
          if (nodo.nodeType !== 3) return;
          var partes = nodo.textContent.split(cifra);
          if (partes.length < 2) return;
          var trozo = document.createDocumentFragment();
          partes.forEach(function (parte, k) {
            if (k % 2) { var b = document.createElement('strong'); b.className = 'cifra'; b.textContent = parte; trozo.appendChild(b); }
            else if (parte) trozo.appendChild(document.createTextNode(parte));
          });
          el.replaceChild(trozo, nodo);
        });
      });
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab');
      b.id = 'btn-' + panel.id; b.setAttribute('aria-controls', panel.id);
      b.innerHTML = '<span class="tema-num">' + (i < 9 ? '0' : '') + (i + 1) + '</span>';
      b.appendChild(document.createTextNode(h.textContent));
      panel.setAttribute('aria-labelledby', b.id);
      barra.appendChild(b); marco.appendChild(panel); botones.push(b); paneles.push(panel);
    });
    var pie = document.createElement('div'); pie.className = 'temas-pie';
    var conteo = document.createElement('span'); conteo.className = 'temas-conteo';
    var siguiente = document.createElement('button'); siguiente.type = 'button'; siguiente.className = 'temas-sig';
    var todo = document.createElement('button'); todo.type = 'button'; todo.className = 'temas-todo';
    pie.appendChild(conteo); pie.appendChild(siguiente); pie.appendChild(todo); marco.appendChild(pie);
    var actual = 0, completo = false;
    function pintar(foco) {
      marco.classList.toggle('temas-completo', completo);
      botones.forEach(function (b, n) {
        var si = !completo && n === actual;
        b.setAttribute('aria-selected', si ? 'true' : 'false'); b.tabIndex = si || completo ? 0 : -1;
        paneles[n].hidden = !completo && n !== actual;
      });
      conteo.textContent = completo ? '' : 'Tema ' + (actual + 1) + ' de ' + paneles.length;
      var prox = (actual + 1) % paneles.length;
      siguiente.hidden = completo;
      siguiente.textContent = prox === 0 ? '← Volver a: ' + titulos[0].textContent : 'Siguiente: ' + titulos[prox].textContent + ' →';
      todo.textContent = completo ? 'Ver por temas' : 'Ver todo el texto';
      if (foco) botones[actual].focus();
    }
    botones.forEach(function (b, n) {
      b.addEventListener('click', function () { actual = n; completo = false; pintar(); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { actual = (n + 1) % botones.length; completo = false; pintar(true); }
        if (e.key === 'ArrowLeft') { actual = (n - 1 + botones.length) % botones.length; completo = false; pintar(true); }
      });
    });
    siguiente.addEventListener('click', function () {
      actual = (actual + 1) % paneles.length; pintar();
      marco.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    todo.addEventListener('click', function () { completo = !completo; pintar(); });
    window.addEventListener('beforeprint', function () { completo = true; pintar(); });
    pintar();
  });

  // Franja final: barras que suben desde el pie y se levantan donde pasa el mouse.
  document.querySelectorAll('.llamado').forEach(function (franja) {
    var cv = document.createElement('canvas'); cv.className = 'llamado-barras'; cv.setAttribute('aria-hidden', 'true');
    franja.appendChild(cv); franja.classList.add('con-barras');
    var x = cv.getContext('2d'); if (!x) return;
    var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var mx = -9999, altos = [], visible = false, t = 0, antes = 0, w = 0, h = 0, dpr = 1;
    function talla() { dpr = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; }
    talla(); addEventListener('resize', talla);
    addEventListener('pointermove', function (e) {
      var b = cv.getBoundingClientRect();
      mx = (e.clientY > b.top - 260 && e.clientY < b.bottom + 40) ? e.clientX - b.left : -9999;
    }, { passive: true });
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
    (function cuadro(ahora) {
      requestAnimationFrame(cuadro);
      var dt = Math.min(0.05, ((ahora || 0) - antes) / 1000); antes = ahora || 0;
      if (!visible || document.hidden || !w) return;
      if (!quieto) t += dt;
      var paso = w < 700 ? 14 : 18, ancho = paso - 6, n = Math.ceil(w / paso) + 1;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
      for (var i = 0; i < n; i++) {
        var cx = i * paso + ancho / 2;
        var base = 0.16 + 0.10 * Math.sin(i * 0.45 + t * 1.1) + 0.07 * Math.sin(i * 0.17 - t * 0.7);
        var d = Math.abs(cx - mx), cerca = Math.max(0, 1 - d / 240);
        var meta = Math.min(1, base + cerca * cerca * 0.85);
        altos[i] = (altos[i] || 0) + (meta - (altos[i] || 0)) * 0.12;
        var alto = Math.max(3, altos[i] * h);
        x.fillStyle = cerca > 0.55 ? '#4A3700' : 'rgba(74,55,0,' + (0.55 + altos[i] * 0.45) + ')';
        x.fillRect(i * paso, h - alto, ancho, alto);
      }
    })();
  });

  // Pestañas: muestran una sección a la vez, sin desplazarse hacia abajo
  document.querySelectorAll('.pestanas').forEach(function (grupo) {
    var tabs = Array.prototype.slice.call(grupo.querySelectorAll('[role="tab"]'));
    var paneles = Array.prototype.slice.call(grupo.querySelectorAll('[role="tabpanel"]'));
    grupo.classList.add('activas');
    function activar(i, foco) {
      tabs.forEach(function (t, n) {
        var si = n === i;
        t.setAttribute('aria-selected', si ? 'true' : 'false');
        t.tabIndex = si ? 0 : -1;
        paneles[n].hidden = !si;
      });
      if (foco) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { activar(i); history.replaceState(null, '', '#' + t.id.slice(2)); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') activar((i + 1) % tabs.length, true);
        if (e.key === 'ArrowLeft') activar((i - 1 + tabs.length) % tabs.length, true);
      });
    });
    var inicial = 0;
    var hash = window.location.hash.slice(1);
    tabs.forEach(function (t, i) { if (t.id === 't-' + hash) inicial = i; });
    activar(inicial);
  });

  // Filas deslizables con flechas
  document.querySelectorAll('.flecha').forEach(function (f) {
    f.addEventListener('click', function () {
      var fila = document.getElementById(f.getAttribute('data-fila'));
      if (!fila) return;
      fila.scrollBy({ left: parseInt(f.getAttribute('data-dir'), 10) * fila.clientWidth * 0.9, behavior: 'smooth' });
    });
  });

  // Filtro de publicaciones por tema
  var filtros = document.querySelectorAll('.filtro');
  filtros.forEach(function (b) {
    b.addEventListener('click', function () {
      var cat = b.getAttribute('data-categoria');
      filtros.forEach(function (x) { x.classList.toggle('activo', x === b); });
      document.querySelectorAll('#lista-publicaciones .publicacion').forEach(function (p) {
        p.hidden = cat !== '' && p.getAttribute('data-categoria') !== cat;
      });
    });
  });

  // Banner rotativo del inicio: cambia solo cada 7 segundos, se detiene al pasar el mouse
  var banner = document.querySelector('.banner');
  if (banner) {
    var diapos = banner.querySelectorAll('.diapo');
    var puntos = banner.querySelectorAll('.punto');
    var pausa = banner.querySelector('.pausa');
    var actual = 0, reloj = null, pausado = false;
    var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    banner.classList.add('con-js');
    function mostrar(n) {
      actual = (n + diapos.length) % diapos.length;
      diapos.forEach(function (d, i) {
        var si = i === actual;
        d.classList.toggle('activa', si);
        d.setAttribute('aria-hidden', si ? 'false' : 'true');
        d.querySelectorAll('a').forEach(function (a) { a.tabIndex = si ? 0 : -1; });
      });
      puntos.forEach(function (p, i) { p.classList.toggle('activo', i === actual); });
      banner.style.setProperty('--avance', '0');
    }
    function iniciar() { detener(); if (!pausado && !quieto) { banner.classList.add('corriendo'); reloj = setInterval(function () { mostrar(actual + 1); reiniciarBarra(); }, 7000); } }
    function detener() { banner.classList.remove('corriendo'); if (reloj) clearInterval(reloj); reloj = null; }
    function reiniciarBarra() { puntos.forEach(function (p) { var s = p.querySelector('span'); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; }); }
    puntos.forEach(function (p) {
      p.addEventListener('click', function () { mostrar(parseInt(p.getAttribute('data-ir'), 10)); reiniciarBarra(); iniciar(); });
    });
    if (pausa) {
      if (quieto) { pausado = true; pausa.setAttribute('aria-pressed', 'true'); pausa.setAttribute('aria-label', 'Reanudar el carrusel'); }
      pausa.addEventListener('click', function () {
        pausado = !pausado; quieto = false;
        pausa.setAttribute('aria-pressed', pausado ? 'true' : 'false');
        pausa.setAttribute('aria-label', pausado ? 'Reanudar el carrusel' : 'Pausar el carrusel');
        if (pausado) detener(); else { reiniciarBarra(); iniciar(); }
      });
    }
    banner.addEventListener('mouseenter', detener);
    banner.addEventListener('mouseleave', iniciar);
    banner.addEventListener('focusin', detener);
    banner.addEventListener('focusout', iniciar);
    var x0 = null;
    banner.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    banner.addEventListener('touchend', function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) { mostrar(actual + (dx < 0 ? 1 : -1)); reiniciarBarra(); iniciar(); }
    });
    mostrar(0); iniciar();
  }

  var form = document.getElementById('formulario-contacto');
  if (!form) return;

  // Preselecciona el servicio si llega desde un botón "Solicitar propuesta"
  var params = new URLSearchParams(window.location.search);
  var servicio = params.get('servicio');
  if (servicio && form.servicio) form.servicio.value = servicio;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var aviso = document.getElementById('aviso-form');
    if (!form.checkValidity()) {
      aviso.textContent = 'Por favor complete su nombre, su correo, el mensaje y la autorización de datos.';
      aviso.classList.add('visible');
      return;
    }
    // Abre WhatsApp con el mensaje escrito; la persona lo envía allí. La página no guarda ni envía estos datos.
    // PENDIENTE: más adelante, enviarlos al servidor (igual que el formulario de Vaeltis).
    var sel = form.servicio, lineas = ['Hola, les escribo desde la página de Auditgerencial.', ''];
    [['Nombre', form.nombre.value], ['Empresa', form.empresa.value], ['Correo', form.correo.value], ['Teléfono', form.telefono.value],
      ['Servicio de interés', sel.value ? sel.options[sel.selectedIndex].text : ''], ['Mensaje', form.mensaje.value]].forEach(function (d) {
      if (d[1].trim()) lineas.push(d[0] + ': ' + d[1].trim());
    });
    lineas.push('Autorización de datos: sí, según la política publicada en la página');
    var url = 'https://wa.me/573218441640?text=' + encodeURIComponent(lineas.join('\n'));
    // Se abre en el mismo toque, para que el celular no bloquee la ventana; si la bloquea, sigue en esta misma pestaña.
    function abrir() {
      var v = window.open(url, '_blank');
      if (v) { try { v.opener = null; } catch (err) { /* sin acceso a la otra ventana */ } } else window.location.href = url;
    }
    // Es un botón y no un enlace para que la analítica no registre la dirección, que lleva los datos.
    var otra = document.createElement('button');
    otra.type = 'button'; otra.className = 'temas-todo'; otra.textContent = 'Abrir WhatsApp otra vez';
    otra.addEventListener('click', abrir);
    aviso.textContent = 'Se abre WhatsApp con su mensaje ya escrito. Toque enviar allí para que nos llegue. ';
    aviso.appendChild(otra);
    aviso.classList.add('visible');
    abrir();
  });
})();

// ── Saludo de fin de año (23-dic-2026 a 6-ene-2027) ─────────────────────────
// Carga saludo-fin-de-ano.js, que vive junto a este archivo. Fuera de esas
// fechas ese archivo no hace nada; en enero se borran este bloque y el archivo.
(function () {
  var yo = document.currentScript && document.currentScript.src;
  if (!yo) return;
  var g = document.createElement('script');
  g.src = yo.replace(/sitio\.js(\?.*)?$/, 'saludo-fin-de-ano.js?v=20261227a');
  g.defer = true;
  document.head.appendChild(g);
})();
