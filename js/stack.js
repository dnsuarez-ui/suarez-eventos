/* ==========================================================================
   Sticky stack entre paneles (Sticky Element).
   Cada .panel que tiene otro .panel después queda pegado mientras el
   siguiente sube y lo tapa, igual que el hero con Nosotros.
   Si el panel es más alto que la pantalla, primero se scrollea entero y
   recién se queda quieto cuando su borde inferior toca el de la pantalla:
   top = min(0, alto de pantalla − alto del panel).
   ========================================================================== */

(function () {
  "use strict";

  var panels = Array.prototype.slice.call(document.querySelectorAll(".panel"));
  var stacked = panels.slice(0, -1);
  if (!stacked.length) return;

  function update() {
    var vh = window.innerHeight;
    stacked.forEach(function (p) {
      p.style.position = "sticky";
      p.style.top = Math.min(0, vh - p.offsetHeight) + "px";
    });
  }

  update();
  window.addEventListener("resize", update);
  if ("ResizeObserver" in window) {
    var ro = new ResizeObserver(update);
    stacked.forEach(function (p) { ro.observe(p); });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
})();
