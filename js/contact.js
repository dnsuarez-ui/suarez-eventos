/* ==========================================================================
   Formulario de contacto.
   Valida acá (nombre, email y mensaje obligatorios) y manda los datos a
   api/contact (función de Vercel que envía el mail con Resend).
   La URL es relativa: funciona igual en staging (www.menda.agency/projects/
   suarez-eventos/, por rewrite) y en la raíz de suarezeventos.com.
   El resultado se anuncia en el párrafo de estado (role="status").
   ========================================================================== */

(function () {
  "use strict";

  var form = document.querySelector("[data-contact-form]");
  if (!form) return;

  var ENDPOINT = "api/contact";
  var TIMEOUT_MS = 15000;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var MSG = {
    invalid: "Completá tu nombre, un email válido y el mensaje.",
    sending: "Enviando…",
    ok: "¡Gracias! Recibimos tu mensaje, te respondemos pronto.",
    error: "No pudimos enviar el mensaje. Probá de nuevo o escribinos por WhatsApp."
  };

  var status = form.querySelector("[data-contact-status]");
  var button = form.querySelector('[type="submit"]');
  var buttonLabel = button.textContent;
  var fields = {
    nombre: form.elements.nombre,
    email: form.elements.email,
    telefono: form.elements.telefono,
    mensaje: form.elements.mensaje
  };
  var started = Date.now();   // para el tiempo mínimo de llenado (antispam)
  var sending = false;

  function value(name) { return fields[name].value.trim(); }

  function isValid(name) {
    if (name === "email") return EMAIL_RE.test(value("email"));
    return value(name) !== "";
  }

  function mark(name, bad) {
    var el = fields[name];
    if (bad) {
      el.setAttribute("aria-invalid", "true");
      el.setAttribute("aria-describedby", status.id);
    } else {
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-describedby");
    }
  }

  function say(text, kind) {
    status.textContent = text;
    status.setAttribute("data-kind", kind || "");
  }

  function setSending(on) {
    sending = on;
    button.setAttribute("aria-disabled", on ? "true" : "false");
    button.textContent = on ? MSG.sending : buttonLabel;
  }

  // Al corregir un campo marcado, se desmarca apenas queda bien
  form.addEventListener("input", function (e) {
    var name = e.target.name;
    if (fields[name] && e.target.getAttribute("aria-invalid") && isValid(name)) mark(name, false);
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;

    var bad = ["nombre", "email", "mensaje"].filter(function (n) { return !isValid(n); });
    ["nombre", "email", "mensaje"].forEach(function (n) { mark(n, bad.indexOf(n) !== -1); });
    if (bad.length) {
      say(MSG.invalid, "error");
      fields[bad[0]].focus();
      return;
    }

    var data = {
      nombre: value("nombre"),
      email: value("email"),
      telefono: value("telefono"),
      mensaje: value("mensaje"),
      sitio_web: form.elements.sitio_web ? form.elements.sitio_web.value : "",
      t: Date.now() - started
    };

    setSending(true);
    say("");

    var ctrl = "AbortController" in window ? new AbortController() : null;
    var timer = ctrl && setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: ctrl ? ctrl.signal : undefined
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j.ok; });
      })
      .catch(function () { return false; })
      .then(function (ok) {
        if (timer) clearTimeout(timer);
        setSending(false);
        if (ok) {
          form.reset();
          started = Date.now();
          say(MSG.ok, "ok");
        } else {
          say(MSG.error, "error");
        }
      });
  });
})();
