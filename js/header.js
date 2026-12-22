/* ==========================================================================
   Header: siempre por encima de todo.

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
