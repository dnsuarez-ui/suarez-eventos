/* ==========================================================================
   Links internos (#servicios, #trabajos, #contacto…) y el logo (vuelve arriba).

   Con el sticky stack el salto nativo del navegador falla: calcula la
   posición del destino como si estuviera pegado, y puede dejarlo tapado por
   la sección que sube encima. Acá se calcula la posición real en el flujo:

   - Destino dentro de una sección que se apila (js/stack.js): se scrollea
     hasta el destino, pero nunca más allá del punto en que la sección queda
     quieta y la siguiente empieza a taparla (su borde inferior en el borde
     inferior de la pantalla).
   - Cualquier otro destino: su posición en el flujo.

   Desplazamiento suave (instantáneo con reduced motion), la URL se
   actualiza y el foco pasa al destino (teclado / lectores de pantalla).
   ========================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var main = document.querySelector("main");
  if (!main) return;

  // Sección de primer nivel (hija de <main>) que contiene al elemento.
  function sectionOf(el) {
    while (el && el.parentElement !== main) el = el.parentElement;
    return el;
  }

  // Posición en el flujo de una sección: lo que miden las anteriores
  // (sticky no cambia el flujo, solo dónde se ve).
  function flowTop(section) {
    var y = main.getBoundingClientRect().top + window.scrollY;
    for (var n = main.firstElementChild; n && n !== section; n = n.nextElementSibling) y += n.offsetHeight;
    return y;
  }

  function headerSpace() {
    var cs = getComputedStyle(document.documentElement);
    return (parseFloat(cs.getPropertyValue("--header-row")) || 0) +
           2 * (parseFloat(cs.getPropertyValue("--header-pad-floating")) || 0);
  }

  function targetY(el) {
    var section = sectionOf(el);
    if (!section) return el.getBoundingClientRect().top + window.scrollY;
    var top = flowTop(section);
    var inner = el === section ? 0 : el.getBoundingClientRect().top - section.getBoundingClientRect().top;
    // Destino dentro de una sección: que no quede debajo del header compacto.
    var y = top + inner - (inner > 0 ? headerSpace() : 0);
    // scroll-margin-top del CSS (ej.: Contacto, que deja aire bajo el header)
    y -= parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    if (getComputedStyle(section).position === "sticky") {
      y = Math.min(y, top + Math.max(0, section.offsetHeight - window.innerHeight));
    }
    return Math.max(0, Math.round(y));
  }

  function go(id, smooth) {
    var el = document.getElementById(id);
    if (!el) return false;
    window.scrollTo({ top: targetY(el), behavior: smooth && !reduceMotion ? "smooth" : "auto" });
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
    return true;
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    // Logo: ya estamos en la página, así que vuelve arriba en vez de recargarla
    // (recargar repetiría la intro).
    var logo = e.target.closest(".site-header__logo");
    if (logo) {
      e.preventDefault();
      requestAnimationFrame(function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        if (location.hash && history.pushState) history.pushState(null, "", location.pathname + location.search);
      });
      return;
    }

    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = decodeURIComponent(a.getAttribute("href").slice(1));
    if (!id) return;
    // Esperar un cuadro: el menú mobile se cierra y libera el scroll del body.
    if (!document.getElementById(id)) return;
    e.preventDefault();
    requestAnimationFrame(function () {
      go(id, true);
      if (history.pushState) history.pushState(null, "", "#" + id);
    });
  });

  // Entrando con #algo en la URL, o con atrás / adelante.
  function fromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (id) go(id, false);
  }
  window.addEventListener("popstate", fromHash);
  if (location.hash) window.addEventListener("load", function () { setTimeout(fromHash, 0); });
})();
