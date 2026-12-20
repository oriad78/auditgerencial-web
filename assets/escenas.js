/* Auditgerencial · figuras 3D interactivas (three.js servido desde el propio sitio, sin terceros).
   Una escena por tipo de página, en los colores de la marca:
     inicio · las tres barras del logo en 3D; giran con el mouse y crecen al tocarlas.
     campo  · campo de barras (cifras vivas); suben donde pasa el mouse.
     red    · red de nodos conectados que gira; el mouse la inclina y enciende los nodos cercanos.
     ondas  · malla de puntos; el mouse y cada clic lanzan una onda.
   Se pausan fuera de pantalla y respetan «reducir movimiento». Sin WebGL queda el diseño plano. */
(function () {
  var cv = document.querySelector('canvas.escena');
  if (!cv) return;
  if (!window.THREE) { cv.parentElement.classList.add('sin-3d'); return; }
  var T = THREE, r;
  try { r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { cv.parentElement.classList.add('sin-3d'); return; }
  var AMARILLO = 0xFFE600, AMBAR = 0xFFC000, CAFE = 0x7F6000, TINTA = 0x4A3700, GRIS = 0xC9CED4;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seccion = cv.parentElement; seccion.classList.add('con-3d');
  var esc = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.1, 200);
  esc.add(new T.AmbientLight(0xffffff, 0.8));
  var sol = new T.DirectionalLight(0xffffff, 0.7); sol.position.set(5, 9, 7); esc.add(sol);

  // Mouse en coordenadas del lienzo (-1..1), aunque el texto esté encima del lienzo.
  var raton = new T.Vector2(9, 9), dentro = false, clics = [];
  addEventListener('pointermove', function (e) {
    var b = cv.getBoundingClientRect();
    raton.x = ((e.clientX - b.left) / b.width) * 2 - 1;
    raton.y = -((e.clientY - b.top) / b.height) * 2 + 1;
    dentro = e.clientY >= b.top && e.clientY <= b.bottom && e.clientX >= b.left && e.clientX <= b.right;
  }, { passive: true });
  seccion.addEventListener('pointerdown', function () { clics.push(1); }, { passive: true });
  var rayo = new T.Raycaster();
  function enPlano(plano) { rayo.setFromCamera(raton, cam); var p = new T.Vector3(); return rayo.ray.intersectPlane(plano, p) ? p : null; }
  function suave(a, b, k) { return a + (b - a) * k; }

  var ESCENAS = {
    /* Las tres barras del logo, de pie sobre una retícula. */
    inicio: function () {
      cam.position.set(0, 3.4, 14.5); cam.lookAt(0, 1.6, 0);
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 6; sol.shadow.bias = -0.0006;
      var sc = sol.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 40; sc.updateProjectionMatrix();
      var grupo = new T.Group(); esc.add(grupo);
      var piso = new T.GridHelper(18, 18, 0xC9CED4, 0xE2E5E8); piso.position.y = 0; grupo.add(piso);
      var sombra = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ color: 0x7F6000, opacity: 0.16 }));
      sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.002; sombra.receiveShadow = true; grupo.add(sombra);
      // Cada barra va de un tono vivo arriba a uno más profundo abajo: color limpio, sin líneas en los bordes.
      var datos = [[-0.78, -0.45, 3.6, 0xFFEA00, 0xF7C600], [0, 0, 2.75, 0xFFC61A, 0xF29D00], [0.78, 0.45, 1.95, 0xA37B00, 0x6E5200]], barras = [];
      datos.forEach(function (d, i) {
        var geo = new T.BoxGeometry(0.92, 1, 0.92); geo.translate(0, 0.5, 0);
        var pos = geo.attributes.position, col = new Float32Array(pos.count * 3), a = new T.Color(d[3]), b = new T.Color(d[4]), c = new T.Color();
        for (var k = 0; k < pos.count; k++) { c.copy(b).lerp(a, pos.getY(k)); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; }
        geo.setAttribute('color', new T.BufferAttribute(col, 3));
        var m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 }));
        m.castShadow = true; m.position.set(d[0], 0, d[1]); m.scale.y = 0.001; m.userData = { alto: d[2], mas: 0, i: i, tono: d[3] };
        grupo.add(m); barras.push(m);
      });
      // Piezas pequeñas que flotan alrededor, unidas por hilos a la barra central.
      var piezas = [], hilos = new T.Group(); grupo.add(hilos);
      for (var n = 0; n < 9; n++) {
        var solido = n % 3 === 0;
        var g = n % 2 ? new T.OctahedronGeometry(0.16) : new T.BoxGeometry(0.22, 0.22, 0.22);
        var p = solido
          ? new T.Mesh(g, new T.MeshStandardMaterial({ color: n % 2 ? AMBAR : AMARILLO, roughness: 0.5 }))
          : new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: 0x8A7A4A }));
        var ang = (n / 9) * Math.PI * 2;
        p.userData = { ang: ang, radio: 2.6 + (n % 3) * 0.75, alto: 0.9 + (n * 0.53) % 3.2, vel: 0.12 + (n % 4) * 0.03 };
        grupo.add(p); piezas.push(p);
        var hg = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]);
        var h = new T.Line(hg, new T.LineBasicMaterial({ color: 0xC9BE9A, transparent: true, opacity: 0.7 })); hilos.add(h); p.userData.hilo = h;
      }
      var giro = -0.5, incl = 0;
      return function (t) {
        var tocada = -1;
        if (dentro) { rayo.setFromCamera(raton, cam); var hit = rayo.intersectObjects(barras, false)[0]; if (hit) tocada = hit.object.userData.i; }
        barras.forEach(function (m, i) {
          var crece = Math.min(1, Math.max(0, (t - 0.15 - i * 0.18) / 0.9)); crece = 1 - Math.pow(1 - crece, 3);
          m.userData.mas = suave(m.userData.mas, tocada === i ? 1 : 0, 0.12);
          m.scale.y = Math.max(0.001, m.userData.alto * crece * (1 + m.userData.mas * 0.14) + Math.sin(t * 0.9 + i) * 0.04 * crece);
          m.material.emissive.setHex(m.userData.tono); m.material.emissiveIntensity = m.userData.mas * 0.22;
        });
        cv.style.cursor = tocada >= 0 ? 'pointer' : '';
        giro = suave(giro, -0.5 + (dentro ? raton.x * 0.55 : 0) + Math.sin(t * 0.25) * 0.12, 0.05);
        incl = suave(incl, dentro ? raton.y * 0.12 : 0, 0.05);
        grupo.rotation.y = giro; grupo.rotation.x = -incl;
        piezas.forEach(function (p) {
          var u = p.userData, a = u.ang + t * u.vel;
          p.position.set(Math.cos(a) * u.radio, u.alto + Math.sin(t * 0.8 + u.ang * 3) * 0.25, Math.sin(a) * u.radio);
          p.rotation.x = t * 0.5 + u.ang; p.rotation.y = t * 0.4;
          var pos = u.hilo.geometry.attributes.position;
          pos.setXYZ(0, 0, 2.4, 0); pos.setXYZ(1, p.position.x, p.position.y, p.position.z); pos.needsUpdate = true;
        });
      };
    },

    /* Campo de barras: cifras vivas que suben donde pasa el mouse. */
    campo: function () {
      cam.position.set(0, 5.4, 9.5); cam.lookAt(0, 0.4, 0);
      var NX = 16, NZ = 8, paso = 0.62, total = NX * NZ;
      var geo = new T.BoxGeometry(0.34, 1, 0.34); geo.translate(0, 0.5, 0);
      var malla = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: 0.6 }), total);
      var aux = new T.Object3D(), cGris = new T.Color(0xD9DDE2), cTinta = new T.Color(TINTA), cAmbar = new T.Color(AMBAR), c = new T.Color();
      var altos = new Float32Array(total); esc.add(malla);
      var plano = new T.Plane(new T.Vector3(0, 1, 0), 0);
      return function (t) {
        var p = dentro ? enPlano(plano) : null, n = 0;
        for (var i = 0; i < NX; i++) for (var j = 0; j < NZ; j++, n++) {
          var x = (i - (NX - 1) / 2) * paso, z = (j - (NZ - 1) / 2) * paso;
          var meta = 0.35 + (Math.sin(i * 0.55 + t * 0.9) + Math.cos(j * 0.8 - t * 0.6)) * 0.22 + (i / NX) * 0.9, cerca = 0;
          if (p) { var d = Math.hypot(x - p.x, z - p.z); cerca = Math.max(0, 1 - d / 2.2); meta += cerca * cerca * 2.4; }
          altos[n] = suave(altos[n], Math.max(0.08, meta), 0.1);
          aux.position.set(x, 0, z); aux.scale.set(1, altos[n], 1); aux.updateMatrix(); malla.setMatrixAt(n, aux.matrix);
          c.copy(cGris).lerp(cTinta, Math.min(1, altos[n] / 2.6) * 0.55); if (cerca > 0.05) c.lerp(cAmbar, Math.min(1, cerca * 1.5));
          malla.setColorAt(n, c);
        }
        malla.instanceMatrix.needsUpdate = true; if (malla.instanceColor) malla.instanceColor.needsUpdate = true;
        malla.rotation.y = -0.35 + (dentro ? raton.x * 0.12 : 0);
      };
    },

    /* Red de nodos: el equipo y los clientes conectados. */
    red: function () {
      cam.position.set(0, 0, 9); cam.lookAt(0, 0, 0);
      var grupo = new T.Group(); esc.add(grupo);
      var ico = new T.IcosahedronGeometry(2.7, 1);
      grupo.add(new T.LineSegments(new T.EdgesGeometry(ico), new T.LineBasicMaterial({ color: GRIS })));
      var dentroG = new T.IcosahedronGeometry(1.25, 0);
      var nucleo = new T.Mesh(dentroG, new T.MeshStandardMaterial({ color: AMBAR, roughness: 0.5, flatShading: true })); grupo.add(nucleo);
      nucleo.add(new T.LineSegments(new T.EdgesGeometry(dentroG), new T.LineBasicMaterial({ color: CAFE })));
      var vistos = {}, nodos = [], pos = ico.attributes.position, esfera = new T.SphereGeometry(0.085, 12, 12);
      for (var i = 0; i < pos.count; i++) {
        var k = pos.getX(i).toFixed(2) + ',' + pos.getY(i).toFixed(2) + ',' + pos.getZ(i).toFixed(2); if (vistos[k]) continue; vistos[k] = 1;
        var nodo = new T.Mesh(esfera, new T.MeshBasicMaterial({ color: TINTA }));
        nodo.position.set(pos.getX(i), pos.getY(i), pos.getZ(i)); nodo.userData.b = 0; grupo.add(nodo); nodos.push(nodo);
      }
      var cT = new T.Color(TINTA), cA = new T.Color(0xE6AD00), v = new T.Vector3(), rx = 0, ry = 0;
      return function (t) {
        ry = suave(ry, t * 0.12 + (dentro ? raton.x * 0.9 : 0), 0.06); rx = suave(rx, 0.25 + (dentro ? -raton.y * 0.5 : 0), 0.06);
        grupo.rotation.set(rx, ry, 0); nucleo.rotation.set(t * 0.3, -t * 0.22, 0);
        nodos.forEach(function (n) {
          v.copy(n.position).applyEuler(grupo.rotation).project(cam);
          var d = Math.hypot(v.x - raton.x, v.y - raton.y), meta = dentro && v.z < 1 ? Math.max(0, 1 - d / 0.45) : 0;
          n.userData.b = suave(n.userData.b, meta, 0.15);
          n.scale.setScalar(1 + n.userData.b * 2.2); n.material.color.copy(cT).lerp(cA, n.userData.b);
        });
      };
    },

    /* Hojas: publicaciones que flotan en abanico; la que señala el mouse se levanta. */
    hojas: function () {
      cam.position.set(0, 0.3, 7.4); cam.lookAt(0, 0, -0.6);
      var grupo = new T.Group(); esc.add(grupo);
      var N = 7, hojas = [], gHoja = new T.BoxGeometry(2.3, 3.1, 0.04);
      var bordes = new T.EdgesGeometry(gHoja), cBlanco = new T.Color(0xFFFFFF), cAmbar = new T.Color(0xFFD75A);
      for (var i = 0; i < N; i++) {
        var h = new T.Mesh(gHoja, new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.9 }));
        h.add(new T.LineSegments(bordes, new T.LineBasicMaterial({ color: 0x8E97A1 })));
        // Renglones y título dibujados sobre la cara de la hoja.
        var titulo = new T.Mesh(new T.BoxGeometry(1.2, 0.16, 0.01), new T.MeshBasicMaterial({ color: TINTA })); titulo.position.set(-0.35, 1.1, 0.03); h.add(titulo);
        var marca = new T.Mesh(new T.BoxGeometry(0.5, 0.07, 0.01), new T.MeshBasicMaterial({ color: AMBAR })); marca.position.set(-0.7, 1.33, 0.03); h.add(marca);
        for (var k = 0; k < 7; k++) {
          var largo = 1.7 - ((k * 3 + i) % 4) * 0.22;
          var ren = new T.Mesh(new T.BoxGeometry(largo, 0.05, 0.01), new T.MeshBasicMaterial({ color: 0xC9CED4 }));
          ren.position.set(-0.95 + largo / 2, 0.7 - k * 0.27, 0.03); h.add(ren);
        }
        var barra = new T.Mesh(new T.BoxGeometry(0.22, 0.3 + (i % 3) * 0.22, 0.01), new T.MeshBasicMaterial({ color: i % 2 ? CAFE : AMBAR }));
        barra.position.set(0.75, -1.2 + barra.geometry.parameters.height / 2, 0.03); h.add(barra);
        h.userData = { f: (i - (N - 1) / 2), sube: 0 }; grupo.add(h); hojas.push(h);
      }
      var giro = 0, v = new T.Vector3();
      return function (t) {
        giro = suave(giro, (dentro ? raton.x * 0.5 : 0) + Math.sin(t * 0.3) * 0.08, 0.06);
        var mejor = -1, dmin = 0.5;
        hojas.forEach(function (h, i) {
          v.copy(h.position).applyEuler(grupo.rotation).project(cam);
          var d = Math.hypot(v.x - raton.x, (v.y - raton.y) * 0.45); if (dentro && d < dmin) { dmin = d; mejor = i; }
        });
        hojas.forEach(function (h, i) {
          var u = h.userData, a = u.f * 0.3;
          u.sube = suave(u.sube, mejor === i ? 1 : 0, 0.12);
          h.position.set(Math.sin(a) * 4.2, Math.sin(t * 0.9 + i * 0.8) * 0.12 + u.sube * 0.55, Math.cos(a) * 4.2 - 4.2 + u.sube * 0.9);
          h.rotation.set(-0.08 - u.sube * 0.1, a * 0.9, u.f * -0.03);
          h.material.color.copy(cBlanco).lerp(cAmbar, u.sube * 0.55);
        });
        grupo.rotation.set(0.12 + (dentro ? -raton.y * 0.08 : 0), giro, 0);
      };
    },

    /* Revisoría Fiscal · el sello con el chulo de aprobación; cada clic lo "estampa". */
    sello: function () {
      cam.position.set(0, 0, 9.5); cam.lookAt(0, 0, 0);
      var grupo = new T.Group(); esc.add(grupo);
      grupo.add(new T.Mesh(new T.TorusGeometry(2.35, 0.13, 16, 90), new T.MeshStandardMaterial({ color: TINTA, roughness: 0.5 })));
      grupo.add(new T.Mesh(new T.TorusGeometry(1.95, 0.025, 8, 90), new T.MeshBasicMaterial({ color: GRIS })));
      var disco = new T.Mesh(new T.CylinderGeometry(1.9, 1.9, 0.14, 64), new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.9 }));
      disco.rotation.x = Math.PI / 2; grupo.add(disco);
      var chulo = new T.Group(), mat = new T.MeshStandardMaterial({ color: AMBAR, roughness: 0.45 });
      var corto = new T.Mesh(new T.BoxGeometry(1.0, 0.36, 0.3), mat); corto.rotation.z = -0.8; corto.position.set(-0.62, -0.32, 0);
      var largo = new T.Mesh(new T.BoxGeometry(2.1, 0.36, 0.3), mat); largo.rotation.z = 0.9; largo.position.set(0.36, 0.2, 0);
      chulo.add(corto); chulo.add(largo); chulo.position.z = 0.22; grupo.add(chulo);
      var corona = new T.Group(); grupo.add(corona);
      for (var i = 0; i < 36; i++) {
        var a = (i / 36) * Math.PI * 2, d = new T.Mesh(new T.BoxGeometry(0.07, i % 3 ? 0.2 : 0.36, 0.07), new T.MeshBasicMaterial({ color: i % 3 ? 0x8E97A1 : CAFE }));
        d.position.set(Math.cos(a) * 2.85, Math.sin(a) * 2.85, 0); d.rotation.z = a - Math.PI / 2; corona.add(d);
      }
      var rx = 0, ry = 0, golpe = 0;
      return function (t) {
        if (clics.length) { golpe = 1; clics.length = 0; }
        golpe = suave(golpe, 0, 0.07);
        ry = suave(ry, (dentro ? raton.x * 0.8 : 0) + Math.sin(t * 0.5) * 0.22, 0.06); rx = suave(rx, dentro ? -raton.y * 0.5 : 0.1, 0.06);
        grupo.rotation.set(rx, ry, 0); corona.rotation.z = t * 0.15;
        var s = 1 + Math.sin(t * 2) * 0.03 - golpe * 0.18; grupo.scale.setScalar(1 - golpe * 0.08);
        chulo.scale.setScalar(s); chulo.position.z = 0.22 + (dentro ? 0.25 : 0) * (1 - golpe);
      };
    },

    /* Auditoría Externa · una lupa que recorre las cifras; lo que queda bajo el lente se resalta. */
    lupa: function () {
      cam.position.set(0, 6, 8.2); cam.lookAt(0, 0.2, 0);
      var NX = 15, NZ = 9, paso = 0.56, total = NX * NZ;
      var geo = new T.BoxGeometry(0.36, 1, 0.36); geo.translate(0, 0.5, 0);
      var malla = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: 0.6 }), total); esc.add(malla);
      var lente = new T.Group(); esc.add(lente);
      var aro = new T.Mesh(new T.TorusGeometry(1.15, 0.1, 14, 60), new T.MeshStandardMaterial({ color: TINTA, roughness: 0.4 })); aro.rotation.x = Math.PI / 2; lente.add(aro);
      var vidrio = new T.Mesh(new T.CircleGeometry(1.1, 48), new T.MeshBasicMaterial({ color: AMBAR, transparent: true, opacity: 0.2, side: T.DoubleSide })); vidrio.rotation.x = -Math.PI / 2; lente.add(vidrio);
      var mango = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1.7, 14), new T.MeshStandardMaterial({ color: TINTA, roughness: 0.4 }));
      mango.rotation.z = Math.PI / 2; mango.rotation.y = -0.7; mango.position.set(1.75, 0, 1.45); lente.add(mango);
      var plano = new T.Plane(new T.Vector3(0, 1, 0), 0), aux = new T.Object3D(), altos = new Float32Array(total);
      var cG = new T.Color(0xD9DDE2), cA = new T.Color(AMBAR), c = new T.Color(), lx = 0, lz = 0;
      return function (t) {
        var p = dentro ? enPlano(plano) : null;
        var mx = p ? Math.max(-4, Math.min(4, p.x)) : Math.sin(t * 0.5) * 2.6, mz = p ? Math.max(-2.4, Math.min(2.4, p.z)) : Math.cos(t * 0.37) * 1.3;
        lx = suave(lx, mx, 0.1); lz = suave(lz, mz, 0.1); lente.position.set(lx, 1.55, lz);
        var n = 0;
        for (var i = 0; i < NX; i++) for (var j = 0; j < NZ; j++, n++) {
          var x = (i - (NX - 1) / 2) * paso, z = (j - (NZ - 1) / 2) * paso;
          var cerca = Math.max(0, 1 - Math.hypot(x - lx, z - lz) / 1.25);
          var meta = 0.16 + ((i * 7 + j * 13) % 5) * 0.05 + cerca * 1.05;
          altos[n] = suave(altos[n], meta, 0.14);
          aux.position.set(x, 0, z); aux.scale.set(1, altos[n], 1); aux.updateMatrix(); malla.setMatrixAt(n, aux.matrix);
          c.copy(cG).lerp(cA, Math.min(1, cerca * 1.6)); malla.setColorAt(n, c);
        }
        malla.instanceMatrix.needsUpdate = true; if (malla.instanceColor) malla.instanceColor.needsUpdate = true;
      };
    },

    /* NIIF · las normas como capas que se separan para verse una por una. */
    capas: function () {
      cam.position.set(0, 2.6, 9.6); cam.lookAt(0, 0.1, 0);
      var grupo = new T.Group(); esc.add(grupo);
      var N = 7, capas = [], g = new T.BoxGeometry(3.8, 0.16, 2.5), bordes = new T.EdgesGeometry(g);
      var tonos = [0xFFFFFF, 0xF1F3F5, AMBAR, 0xFFFFFF, 0xE2E5E8, CAFE, 0xFFFFFF];
      for (var i = 0; i < N; i++) {
        var m = new T.Mesh(g, new T.MeshStandardMaterial({ color: tonos[i], roughness: 0.75 }));
        m.add(new T.LineSegments(bordes, new T.LineBasicMaterial({ color: 0x6B747E })));
        for (var k = 0; k < 3; k++) {
          var r = new T.Mesh(new T.BoxGeometry(1.5 - k * 0.35, 0.01, 0.08), new T.MeshBasicMaterial({ color: tonos[i] === 0xFFFFFF || tonos[i] === 0xF1F3F5 || tonos[i] === 0xE2E5E8 ? 0xAEB5BD : TINTA }));
          r.position.set(-0.9 + (1.5 - k * 0.35) / 2 - 0.6, 0.086, -0.7 + k * 0.3); m.add(r);
        }
        m.userData = { base: tonos[i], sale: 0 }; grupo.add(m); capas.push(m);
      }
      var sep = 0.26, giro = -0.55, cBase = new T.Color(), cA = new T.Color(0xFFD75A), v = new T.Vector3();
      return function (t) {
        sep = suave(sep, dentro ? 0.72 : 0.26 + Math.sin(t * 0.6) * 0.05, 0.06);
        giro = suave(giro, -0.55 + (dentro ? raton.x * 0.45 : 0), 0.06);
        grupo.rotation.set(0.3, giro, 0);
        var mejor = -1, dmin = 0.16;
        capas.forEach(function (m, i) { v.copy(m.position).applyEuler(grupo.rotation).project(cam); var d = Math.abs(v.y - raton.y); if (dentro && d < dmin) { dmin = d; mejor = i; } });
        capas.forEach(function (m, i) {
          var u = m.userData; u.sale = suave(u.sale, mejor === i ? 1 : 0, 0.12);
          m.position.set(u.sale * 0.7, (i - (N - 1) / 2) * sep, u.sale * 0.5);
          m.rotation.y = (i - (N - 1) / 2) * 0.05 * (sep / 0.26 - 1);
          m.material.color.copy(cBase.setHex(u.base)).lerp(cA, u.sale * 0.6);
        });
      };
    },

    /* Outsourcing · engranajes: el área contable funcionando sin que usted la empuje. */
    engranajes: function () {
      cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
      var grupo = new T.Group(); esc.add(grupo);
      function engranaje(radio, dientes, color) {
        var e = new T.Group(), mat = new T.MeshStandardMaterial({ color: color, roughness: 0.5, metalness: 0.1 });
        var cuerpo = new T.Mesh(new T.CylinderGeometry(radio, radio, 0.4, 48), mat); cuerpo.rotation.x = Math.PI / 2; e.add(cuerpo);
        for (var i = 0; i < dientes; i++) {
          var a = (i / dientes) * Math.PI * 2, d = new T.Mesh(new T.BoxGeometry(0.34, 0.3, 0.4), mat);
          d.position.set(Math.cos(a) * (radio + 0.11), Math.sin(a) * (radio + 0.11), 0); d.rotation.z = a; e.add(d);
        }
        var eje = new T.Mesh(new T.CylinderGeometry(radio * 0.3, radio * 0.3, 0.46, 32), new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.8 })); eje.rotation.x = Math.PI / 2; e.add(eje);
        for (var k = 0; k < 4; k++) {
          var b = k * Math.PI / 2 + 0.78, h = new T.Mesh(new T.CylinderGeometry(radio * 0.16, radio * 0.16, 0.46, 20), new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.8 }));
          h.rotation.x = Math.PI / 2; h.position.set(Math.cos(b) * radio * 0.63, Math.sin(b) * radio * 0.63, 0); e.add(h);
        }
        grupo.add(e); return e;
      }
      var A = engranaje(1.7, 18, TINTA), B = engranaje(1.13, 12, AMBAR), C = engranaje(0.75, 8, CAFE);
      A.position.set(-1.25, -0.5, 0);
      var dAB = 1.7 + 1.13 + 0.22, aAB = 0.5; B.position.set(A.position.x + Math.cos(aAB) * dAB, A.position.y + Math.sin(aAB) * dAB, 0);
      var dBC = 1.13 + 0.75 + 0.22, aBC = -0.95; C.position.set(B.position.x + Math.cos(aBC) * dBC, B.position.y + Math.sin(aBC) * dBC, 0);
      var ang = 0, vel = 0.4, antes = 0, rx = 0, ry = 0;
      return function (t) {
        var dt = t - antes; antes = t;
        vel = suave(vel, dentro ? 0.5 + (raton.x + 1) * 0.9 : 0.4, 0.05); ang += vel * dt;
        A.rotation.z = ang;
        B.rotation.z = -ang * 18 / 12 + aAB * (1 + 18 / 12) + Math.PI / 12;
        C.rotation.z = (ang * 18 / 12 - aAB * (1 + 18 / 12) - Math.PI / 12) * 12 / 8 + aBC * (1 + 12 / 8) + Math.PI / 8;
        ry = suave(ry, -0.35 + (dentro ? raton.x * 0.35 : 0), 0.06); rx = suave(rx, 0.12 + (dentro ? -raton.y * 0.3 : 0), 0.06);
        grupo.rotation.set(rx, ry, 0);
      };
    },

    /* Oficial de cumplimiento · radar: la consulta en listas barre y enciende cada contraparte. */
    radar: function () {
      cam.position.set(0, 5.4, 8.4); cam.lookAt(0, -0.2, 0);
      var g = new T.Group(); esc.add(g);
      [1, 2, 3].forEach(function (rr) {
        var a = new T.Mesh(new T.RingGeometry(rr - 0.014, rr + 0.014, 96), new T.MeshBasicMaterial({ color: GRIS, side: T.DoubleSide })); a.rotation.x = -Math.PI / 2; g.add(a);
      });
      var pivote = new T.Group(); g.add(pivote);
      var haz = new T.Mesh(new T.CircleGeometry(3, 48, 0, 0.9), new T.MeshBasicMaterial({ color: AMBAR, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false }));
      haz.rotation.x = -Math.PI / 2; haz.position.y = 0.01; pivote.add(haz);
      var eje = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.5, 24), new T.MeshStandardMaterial({ color: CAFE, roughness: 0.5 })); eje.position.y = 0.25; g.add(eje);
      var puntos = [], esf = new T.SphereGeometry(0.11, 16, 16), cG = new T.Color(0xB9BFC6), cA = new T.Color(AMBAR), cT = new T.Color(TINTA);
      for (var n = 0; n < 16; n++) {
        var th = (n * 2.399) % (Math.PI * 2), rr = 0.7 + ((n * 0.37) % 1) * 2.2;
        var p = new T.Mesh(esf, new T.MeshStandardMaterial({ color: 0xB9BFC6, roughness: 0.5 }));
        p.position.set(Math.cos(th) * rr, 0.11, -Math.sin(th) * rr); p.userData = { th: th, alerta: n % 7 === 3 }; g.add(p); puntos.push(p);
      }
      var gy = 0, gx = 0, DOS = Math.PI * 2;
      return function (t) {
        var ang = t * 0.9; pivote.rotation.y = ang;
        puntos.forEach(function (p) {
          var d = (((ang + 0.9 - p.userData.th) % DOS) + DOS) % DOS, luz = Math.max(0, 1 - d / 2.6);
          p.material.color.copy(cG).lerp(p.userData.alerta ? cT : cA, luz); p.scale.setScalar(1 + luz * (p.userData.alerta ? 1.1 : 0.5));
        });
        gy = suave(gy, dentro ? raton.x * 0.5 : Math.sin(t * 0.2) * 0.15, 0.05); gx = suave(gx, dentro ? -raton.y * 0.18 : 0, 0.05);
        g.rotation.set(gx, gy, 0);
      };
    },

    /* Due diligence · el cubo se abre para mirar la empresa por dentro, hasta su núcleo. */
    cubo: function () {
      cam.position.set(0, 0, 10.5); cam.lookAt(0, 0, 0);
      var grupo = new T.Group(); esc.add(grupo);
      var g = new T.BoxGeometry(0.82, 0.82, 0.82), bordes = new T.EdgesGeometry(g), piezas = [];
      for (var x = -1; x <= 1; x++) for (var y = -1; y <= 1; y++) for (var z = -1; z <= 1; z++) {
        var centro = !x && !y && !z, esquina = Math.abs(x) + Math.abs(y) + Math.abs(z) === 3;
        var m = new T.Mesh(g, new T.MeshStandardMaterial({ color: centro ? AMBAR : esquina ? 0xE2E5E8 : 0xFFFFFF, roughness: 0.7 }));
        m.add(new T.LineSegments(bordes, new T.LineBasicMaterial({ color: centro ? CAFE : 0x6B747E })));
        m.userData = { b: new T.Vector3(x, y, z).multiplyScalar(0.88), centro: centro }; grupo.add(m); piezas.push(m);
      }
      var abre = 0.04, rx = 0.5, ry = 0.6;
      return function (t) {
        abre = suave(abre, dentro ? 0.95 : 0.06 + (Math.sin(t * 0.7) + 1) * 0.06, 0.06);
        ry = suave(ry, t * 0.22 + (dentro ? raton.x * 0.9 : 0), 0.06); rx = suave(rx, 0.5 + (dentro ? -raton.y * 0.5 : 0), 0.06);
        grupo.rotation.set(rx, ry, 0);
        piezas.forEach(function (m) {
          var u = m.userData; m.position.copy(u.b).multiplyScalar(1 + abre * 1.05);
          if (u.centro) { m.scale.setScalar(1 + abre * 0.35 + Math.sin(t * 2.4) * 0.04); m.rotation.set(t * 0.6, t * 0.5, 0); }
        });
      };
    },

    /* Presupuesto · la tendencia: lo ejecutado en sólido y lo proyectado en trazo. */
    tendencia: function () {
      cam.position.set(0, 3.2, 12); cam.lookAt(0, 1.9, 0);
      var grupo = new T.Group(); esc.add(grupo);
      var N = 11, REAL = 7, barras = [], g = new T.BoxGeometry(0.46, 1, 0.46); g.translate(0, 0.5, 0);
      var bordes = new T.EdgesGeometry(g);
      for (var i = 0; i < N; i++) {
        var b;
        if (i < REAL) { b = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xD9DDE2, roughness: 0.6 })); b.add(new T.LineSegments(bordes, new T.LineBasicMaterial({ color: 0x8E97A1 }))); }
        else { b = new T.LineSegments(bordes, new T.LineBasicMaterial({ color: CAFE })); }
        b.position.x = (i - (N - 1) / 2) * 0.72; b.userData = { h: 0.7 + i * 0.3 + ((i * 5) % 3) * 0.18, mas: 0 }; grupo.add(b); barras.push(b);
      }
      var puntos = [], lg = new T.BufferGeometry().setFromPoints(barras.map(function () { return new T.Vector3(); }));
      grupo.add(new T.Line(lg, new T.LineBasicMaterial({ color: 0xE6AD00 })));
      barras.forEach(function (b, i) { var s = new T.Mesh(new T.SphereGeometry(0.09, 14, 14), new T.MeshBasicMaterial({ color: i < REAL ? TINTA : CAFE })); grupo.add(s); puntos.push(s); });
      var guia = new T.Mesh(new T.SphereGeometry(0.2, 20, 20), new T.MeshStandardMaterial({ color: AMBAR, roughness: 0.4 })); grupo.add(guia);
      grupo.add(new T.GridHelper(9, 12, 0xC9CED4, 0xE2E5E8));
      var cG = new T.Color(0xD9DDE2), cA = new T.Color(AMBAR), sel = REAL - 1, gx = 0, gy = 0, giro = -0.4;
      return function (t) {
        var objetivo = dentro ? Math.round((raton.x * 0.5 + 0.5) * (N - 1)) : Math.floor((t * 0.8) % N);
        sel = Math.max(0, Math.min(N - 1, objetivo));
        var pos = lg.attributes.position;
        barras.forEach(function (b, i) {
          var u = b.userData, crece = Math.min(1, Math.max(0, (t - 0.1 - i * 0.08) / 0.7)); crece = 1 - Math.pow(1 - crece, 3);
          u.mas = suave(u.mas, sel === i ? 1 : 0, 0.14);
          var h = Math.max(0.01, (u.h + Math.sin(t * 0.9 + i * 0.6) * 0.06 + u.mas * 0.3) * crece);
          b.scale.y = h; if (b.material.color && i < REAL) b.material.color.copy(cG).lerp(cA, u.mas);
          puntos[i].position.set(b.position.x, h + 0.25, 0); pos.setXYZ(i, b.position.x, h + 0.25, 0);
        });
        pos.needsUpdate = true;
        gx = suave(gx, puntos[sel].position.x, 0.18); gy = suave(gy, puntos[sel].position.y, 0.18); guia.position.set(gx, gy, 0);
        giro = suave(giro, -0.4 + (dentro ? raton.x * 0.18 : 0), 0.06); grupo.rotation.y = giro;
      };
    },

    /* Ondas: una malla de puntos que responde al mouse y a cada clic. */
    ondas: function () {
      cam.position.set(0, 4.6, 8.5); cam.lookAt(0, 0, 0);
      var NX = 46, NZ = 26, N = NX * NZ, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), n = 0;
      for (var i = 0; i < NX; i++) for (var j = 0; j < NZ; j++, n++) { pos[n * 3] = (i - (NX - 1) / 2) * 0.27; pos[n * 3 + 2] = (j - (NZ - 1) / 2) * 0.27; }
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
      esc.add(new T.Points(geo, new T.PointsMaterial({ size: 0.11, vertexColors: true })));
      var plano = new T.Plane(new T.Vector3(0, 1, 0), 0), ondas = [], ultima = -9, cG = new T.Color(0x8E97A1), cA = new T.Color(0xE6AD00), c = new T.Color();
      return function (t) {
        var p = dentro ? enPlano(plano) : null;
        if (p && clics.length) { ondas.push({ x: p.x, z: p.z, t0: t, f: 1.4 }); }
        clics.length = 0;
        if (p && t - ultima > 0.5) { ondas.push({ x: p.x, z: p.z, t0: t, f: 0.45 }); ultima = t; }
        if (!quieto && !p && t - ultima > 3) { ondas.push({ x: (Math.random() - 0.5) * 8, z: (Math.random() - 0.5) * 4, t0: t, f: 0.6 }); ultima = t; }
        while (ondas.length && t - ondas[0].t0 > 6) ondas.shift();
        for (var n = 0; n < N; n++) {
          var k = n * 3, y = Math.sin(pos[k] * 0.6 + t * 0.8) * 0.08, brillo = 0;
          for (var q = 0; q < ondas.length; q++) {
            var o = ondas[q], dd = Math.hypot(pos[k] - o.x, pos[k + 2] - o.z) - (t - o.t0) * 3.2;
            if (Math.abs(dd) < 1.2) { var a = Math.cos(dd * 2.6) * (1 - Math.abs(dd) / 1.2) * o.f * Math.max(0, 1 - (t - o.t0) / 6); y += a * 0.55; brillo = Math.max(brillo, a); }
          }
          pos[k + 1] = y; c.copy(cG); if (brillo > 0.05) c.lerp(cA, Math.min(1, brillo * 1.6));
          col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      };
    }
  };

  var crear = ESCENAS[cv.dataset.escena]; if (!crear) return;
  var paso = crear();
  function talla() {
    var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  // El banner cambia de alto mientras cargan la letra y el texto: se vuelve a medir cada vez,
  // para que el dibujo nunca quede estirado (se veía un logo plano y gigante al abrir).
  talla(); addEventListener('resize', talla);
  if (window.ResizeObserver) new ResizeObserver(talla).observe(cv);
  var visible = true; new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
  var t = 3, antes = 0;   // arranca ya armada: las barras no suben al abrir la página
  (function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    var dt = Math.min(0.05, ((ahora || 0) - antes) / 1000); antes = ahora || 0;   // reloj real: igual de rápido en cualquier equipo
    if (!visible || document.hidden || !cv.clientWidth) return;
    if (!quieto) t += dt;
    if (cv.width !== Math.round(cv.clientWidth * r.getPixelRatio()) || cv.height !== Math.round(cv.clientHeight * r.getPixelRatio())) talla();
    paso(t); r.render(esc, cam);
    if (!cv.classList.contains('lista')) cv.classList.add('lista');   // aparece suave, ya con su tamaño
  })();
})();
