/* ==========================================================================
   Marquee de Clientes.

   [data-marquee="1"]    fila en loop continuo hacia la derecha.
   [data-marquee="-1"]   fila en loop continuo hacia la izquierda.
   [data-marquee-group]  el conjunto se inclina con el scroll, pero recién
                         cuando la sección pasa el centro de la pantalla:
                         0° mientras llega y se centra, hasta --marquee-tilt
                         cuando termina de irse (con aceleración suave).

   - Velocidad: --marquee-speed (px/s). Cada fila se repite lo necesario para
     no mostrar nunca el final; el corrimiento da la vuelta sin saltos.
   - Al pasar el mouse o el foco por una fila, frena suave y se detiene
     (para leer). Al salir, retoma.
   - Solo corre mientras la sección está en pantalla y la pestaña visible.
   - Con reduced motion: filas quietas y rectas.
   ========================================================================== */

(function () {
  "use strict";

  var group = document.querySelector("[data-marquee-group]");
  if (!group) return;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  var EASE = 4;          // qué tan rápido frena / arranca (1/s)
  var section = group.closest("section") || group;
  var rootStyle = getComputedStyle(document.documentElement);
  var speed = 40, tiltMax = 0;

  var rows = Array.prototype.slice.call(group.querySelectorAll("[data-marquee]")).map(function (el) {
    var track = el.querySelector(".marquee__track");
    var row = {
      el: el, track: track, originals: Array.prototype.slice.call(track.children),
      dir: parseFloat(el.getAttribute("data-marquee")) || 1,
      copyW: 1, x: 0, v: 1, target: 1
    };
    function hold(on) { row.target = on ? 0 : 1; wake(); }
    el.addEventListener("mouseenter", function () { hold(true); });
    el.addEventListener("mouseleave", function () { hold(false); });
    el.addEventListener("focusin", function () { hold(true); });
    el.addEventListener("focusout", function () { hold(false); });
    return row;
  });

  // Repite el contenido hasta cubrir el ancho de la fila + una copia de margen.
  function fill(row) {
    while (row.track.children.length > row.originals.length) row.track.removeChild(row.track.lastChild);
    var gap = parseFloat(getComputedStyle(row.track).columnGap) || 0;
    row.copyW = row.track.scrollWidth + gap;
    var need = Math.ceil(row.el.clientWidth / row.copyW) + 1;
    for (var c = 0; c < need; c++) {
      row.originals.forEach(function (node) {
        var clone = node.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        clone.querySelectorAll("a, button, [tabindex]").forEach(function (n) { n.setAttribute("tabindex", "-1"); });
        row.track.appendChild(clone);
      });
    }
    row.x = row.x % row.copyW;
  }

  function measure() {
    // px/s pensados para 1440: en pantallas grandes todo crece con --s, la velocidad también
    speed = (parseFloat(rootStyle.getPropertyValue("--marquee-speed")) || 40) *
            (parseFloat(rootStyle.getPropertyValue("--s")) || 1);
    tiltMax = parseFloat(rootStyle.getPropertyValue("--marquee-tilt")) || 0;
    rows.forEach(fill);
    tilt();
    draw();
  }

  /* ---------- Inclinación (scroll) ---------- */

  var lastTilt = null;
  function tilt() {
    var vh = window.innerHeight;
    var r = section.getBoundingClientRect();
    // 0 cuando el centro de la sección está en el centro de la pantalla,
    // 1 cuando la sección terminó de irse por arriba.
    var center = r.top + r.height / 2;
    var t = (vh / 2 - center) / (vh / 2 + r.height / 2);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var deg = -tiltMax * t * t;                  // arranca suave
    deg = Math.round(deg * 1000) / 1000;
    if (deg === lastTilt) return;
    lastTilt = deg;
    group.style.transform = deg ? "rotate(" + deg + "deg)" : "";
  }

  /* ---------- Loop continuo (tiempo) ---------- */

  function draw() {
    rows.forEach(function (row) {
      var tx = row.dir > 0 ? row.x - row.copyW : -row.x;
      row.track.style.transform = "translate3d(" + tx.toFixed(2) + "px,0,0)";
    });
  }

  var running = false, lastT = 0, inView = false;

  function frame(now) {
    if (!running) return;
    var dt = Math.min((now - lastT) / 1000, 0.05);   // tope por si el navegador se durmió
    lastT = now;
    var k = 1 - Math.exp(-EASE * dt);
    rows.forEach(function (row) {
      row.v += (row.target - row.v) * k;
      row.x = (row.x + speed * row.v * dt) % row.copyW;
    });
    draw();
    requestAnimationFrame(frame);
  }

  function wake() {
    var should = inView && !document.hidden;
    if (should && !running) {
      running = true;
      lastT = performance.now();
      requestAnimationFrame(frame);
    } else if (!should) {
      running = false;
    }
  }

  var queued = false;
  window.addEventListener("scroll", function () {
    if (queued || !inView) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; tilt(); });
  }, { passive: true });
  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", wake);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();

  if (!("IntersectionObserver" in window)) { inView = true; wake(); return; }
  new IntersectionObserver(function (e) {
    inView = e[0].isIntersecting;
    if (inView) tilt();
    wake();
  }, { rootMargin: "100px 0px" }).observe(section);
})();
