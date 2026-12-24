/* ==========================================================================
   Trabajos: la sección queda fija y la tira de piezas se desplaza en
   horizontal según el scroll vertical (1 px de scroll = 1 px de recorrido).

   - work.js fija --work-run en la sección (= ancho que sobra de la tira) para
     que dure exactamente lo necesario hasta mostrar la última pieza.
   - Al principio hay una pausa corta (HOLD) para leer el título.
   - Solo trabaja mientras la sección está en pantalla.
   - Videos: se reproducen solo mientras se ven (también con reduced motion:
     son el contenido y se mueven dentro de su marco, no desplazan la pantalla).
   ========================================================================== */

(function () {
  "use strict";

  var section = document.querySelector("[data-work]");
  if (!section) return;
  var pin = section.querySelector("[data-work-pin]");
  var viewport = section.querySelector("[data-work-viewport]");
  var track = section.querySelector("[data-work-track]");
  var items = Array.prototype.slice.call(track.children);
  var medias = items.map(function (li) { return li.querySelector(".work__media"); });

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HOLD = 0.15;            // fracción de pantalla de scroll quieto antes de arrancar
  var EDGE_SCALE = 0.78;      // escala de una pieza "apagada" en el borde
  var EDGE_DIM = 0.85;        // oscuridad de una pieza en el borde (0 = nada, 1 = negro)

  // Capa que oscurece cada pieza en los extremos.
  var shades = items.map(function (li) {
    var s = document.createElement("span");
    s.className = "work__shade";
    s.setAttribute("aria-hidden", "true");
    li.appendChild(s);
    return s;
  });

  var run = 0, hold = 0, vw = 0, margin = 0, offsets = [], widths = [];
  var lastX = null, active = false, queued = false;

  function measure() {
    vw = viewport.clientWidth;
    track.style.transform = "none";
    run = Math.max(0, Math.ceil(track.scrollWidth - vw));
    hold = Math.round(window.innerHeight * HOLD);
    section.style.setProperty("--work-run", (run + hold) + "px");
    margin = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    offsets = items.map(function (li) { return li.offsetLeft; });
    widths = items.map(function (li) { return li.offsetWidth; });
    lastX = null;
    update();
  }

  function update() {
    queued = false;
    var scrolled = -section.getBoundingClientRect().top - hold;
    var x = scrolled < 0 ? 0 : scrolled > run ? run : scrolled;
    x = Math.round(x * 10) / 10;
    if (x === lastX) return;
    lastX = x;
    track.style.transform = "translate3d(" + (-x) + "px,0,0)";
    if (reduceMotion) return;
    for (var i = 0; i < items.length; i++) {
      var left = offsets[i] - x, w = widths[i];

      // Parallax: -1 cuando la pieza está en el borde derecho, 1 en el izquierdo.
      var s = 1 - ((left + w / 2) / vw) * 2;
      s = s < -1 ? -1 : s > 1 ? 1 : s;
      medias[i].style.transform = "translate3d(" + (s * 7).toFixed(2) + "%,0,0)";

      // Encendido en los extremos: 1 = entera dentro de los márgenes, 0 = afuera.
      var inside = (Math.min(left + w, vw - margin) - Math.max(left, margin)) / w;
      inside = inside < 0 ? 0 : inside > 1 ? 1 : inside;
      var e = inside * inside * (3 - 2 * inside);            // suavizado (smoothstep)
      items[i].style.transform = e === 1 ? "" : "scale(" + (EDGE_SCALE + (1 - EDGE_SCALE) * e).toFixed(4) + ")";
      shades[i].style.opacity = ((1 - e) * EDGE_DIM).toFixed(3);
    }
  }

  function onScroll() {
    if (queued || !active) return;
    queued = true;
    requestAnimationFrame(update);
  }

  measure();
  window.addEventListener("scroll", onScroll, { passive: true });
  var resizeQueued = false;
  window.addEventListener("resize", function () {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(function () { resizeQueued = false; measure(); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener("load", measure);

  // Posters de los videos: van en data-poster para no bajarlos al abrir la
  // página; se ponen una pantalla antes de que la sección llegue.
  var videos = Array.prototype.slice.call(section.querySelectorAll("video"));
  function setPosters() {
    videos.forEach(function (v) {
      var p = v.getAttribute("data-poster");
      if (p) { v.poster = p; v.removeAttribute("data-poster"); }
    });
  }

  if (!("IntersectionObserver" in window)) { setPosters(); active = true; return; }

  var posterIO = new IntersectionObserver(function (e) {
    if (!e[0].isIntersecting) return;
    setPosters();
    posterIO.disconnect();
  }, { rootMargin: "100% 0px" });
  posterIO.observe(section);

  new IntersectionObserver(function (e) {
    active = e[0].isIntersecting;
    section.classList.toggle("is-active", active);   // pausa / reanuda el movimiento de las fotos
    if (active) update();
  }).observe(section);

  // Videos: play / pause según visibilidad real (incluye el desplazamiento horizontal).
  if (!videos.length) return;
  var vio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) {
        if (v.preload === "none") v.preload = "auto";
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        v.pause();
      }
    });
  }, { threshold: 0.2 });
  videos.forEach(function (v) { vio.observe(v); });
})();
