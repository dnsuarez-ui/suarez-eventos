/* ==========================================================================
   Formulario de contacto — PROVISORIO.
   Todavía no hay a dónde enviarlo: el envío se frena acá para que la página
   no se recargue. Cuando haya dominio, reemplazar por el envío real
   (fetch a un endpoint o action del servicio de formularios elegido).
   ========================================================================== */

(function () {
  "use strict";

  var form = document.querySelector("[data-contact-form]");
  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
  });
})();
