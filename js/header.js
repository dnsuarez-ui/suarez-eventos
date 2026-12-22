/* ==========================================================================
   Header: siempre por encima de todo. Al final, el menú mobile.

   Siempre visible (el botón Contacto tiene que estar a mano).

   - Arriba de todo (sobre el hero): transparente.
   - En cuanto se scrollea: compacto y de vidrio (.is-solid).
   - Sobre una sección con data-header="brand" (la roja) agrega .is-on-brand:
     vidrio casi sin tinte, logo en blanco y botón Contacto invertido.
   ========================================================================== */

(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  if (!header) return;

  var solid = false, onBrand = false, queued = false;
  // Secciones que pasan por debajo del header, en orden del documento: la última
  // que lo cruza es la visible (las anteriores quedan pegadas detrás).
  var panels = document.querySelectorAll("main > section");

  function set(cls, on) { header.classList.toggle(cls, on); }

  function update() {
    queued = false;
    // Vidrio en cuanto la página deja de estar arriba de todo.
    var s = window.scrollY > 4;
    if (s !== solid) { solid = s; set("is-solid", s); }

    // Qué sección hay debajo del header: la última (en el orden del documento)
    // que lo cubre, porque en el sticky stack cada sección tapa a la anterior.
    var probe = header.offsetHeight / 2, under = null;
    for (var i = 0; i < panels.length; i++) {
      var r = panels[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) under = panels[i];
    }
    var b = !!under && under.getAttribute("data-header") === "brand";
    if (b !== onBrand) { onBrand = b; set("is-on-brand", b); }
  }

  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
})();

/* ==========================================================================
   Menú mobile
   ========================================================================== */
(function () {
  "use strict";

  var toggle = document.querySelector("[data-menu-toggle]");
  var nav = document.querySelector("[data-menu]");
  if (!toggle || !nav) return;

  var label = toggle.querySelector(".site-header__toggle-text");
  var mq = window.matchMedia("(max-width: 767.98px)");
  var inertTargets = Array.prototype.slice.call(document.querySelectorAll(".skip-link, body > main, body > footer"));

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    if (label) label.textContent = open ? "Cerrar" : "Menú";
    document.documentElement.classList.toggle("menu-open", open);
    // Con el menú abierto (pantalla completa) el foco no se va al contenido
    // de atrás: solo quedan activos el header y el menú.
    inertTargets.forEach(function (el) { el.inert = open; });
  }

  toggle.addEventListener("click", function () {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  // Cualquier link del header (nav o botón Contacto) cierra el menú
  (nav.closest("header") || nav).addEventListener("click", function (e) {
    if (e.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });

  var onChange = function () { if (!mq.matches) setOpen(false); };
  if (mq.addEventListener) mq.addEventListener("change", onChange); else mq.addListener(onChange);
})();
