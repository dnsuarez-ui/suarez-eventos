/* ==========================================================================
   Revelados al hacer scroll (reutilizable en cualquier sección).

   [data-scroll-words]  El texto se "enciende" palabra por palabra a medida que
                        se scrollea: arranca en --reveal-dim (tokens.css) y
                        cada palabra sube a 1. Respeta <strong>, <em>, etc.
                        Opcional: data-start / data-end = posición del borde
                        superior del texto en la pantalla (0 arriba, 1 abajo)
                        donde empieza y termina. Por defecto 0.85 → 0.3.

   [data-reveal]        Agrega .is-in una sola vez cuando el bloque entra en
                        pantalla. La animación la define el CSS de la sección.

   Con prefers-reduced-motion no hace nada: todo queda visible.
   ========================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  /* ---------- Bloques que entran una vez ---------- */

  // Entra cuando se ve el 25 % del bloque, o un 25 % de la pantalla si el
  // bloque es mucho más alto que ella (si no, en pantallas bajas nunca entraría).
  // Si ya está en pantalla al cargar, entra enseguida.
  var REVEAL_AT = 0.25;
  var seen = [];
  var steps = [];
  for (var s = 0; s <= REVEAL_AT + 1e-9; s += 0.025) steps.push(Math.round(s * 1000) / 1000);

  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var first = seen.indexOf(e.target) === -1;
      if (first) seen.push(e.target);
      if (!e.isIntersecting) return;
      var enough = e.intersectionRatio >= REVEAL_AT - 1e-3 ||
        (e.rootBounds && e.intersectionRect.height >= e.rootBounds.height * REVEAL_AT);
      if (!first && !enough) return;
      e.target.classList.add("is-in");
      revealIO.unobserve(e.target);
    });
  }, { threshold: steps, rootMargin: "0px 0px -10% 0px" });

  document.querySelectorAll("[data-reveal]").forEach(function (el) { revealIO.observe(el); });

  /* ---------- Texto que se enciende con el scroll ---------- */

  var dim = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--reveal-dim")) || 0.3;
  var SOFT = 4; // cuántas palabras abarca el borde entre apagado y encendido

  // Envuelve cada palabra en un <span>, sin tocar las etiquetas internas.
  function splitWords(root) {
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var span = document.createElement("span");
            span.textContent = part;
            frag.appendChild(span);
            words.push({ el: span, op: -1 });
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    })(root);
    return words;
  }

  var blocks = [];
  document.querySelectorAll("[data-scroll-words]").forEach(function (el) {
    blocks.push({
      el: el,
      words: splitWords(el),
      start: parseFloat(el.getAttribute("data-start")) || 0.85,
      end: parseFloat(el.getAttribute("data-end")) || 0.3,
      active: false
    });
  });
  if (!blocks.length) return;

  function update() {
    var vh = window.innerHeight;
    blocks.forEach(function (b) {
      if (!b.active) return;
      var top = b.el.getBoundingClientRect().top;
      var p = (b.start * vh - top) / ((b.start - b.end) * vh);
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      var n = b.words.length;
      var head = p * (n + SOFT);
      for (var i = 0; i < n; i++) {
        var lit = (head - i) / SOFT;
        lit = lit < 0 ? 0 : lit > 1 ? 1 : lit;
        var op = Math.round((dim + (1 - dim) * lit) * 100) / 100;
        if (op !== b.words[i].op) {
          b.words[i].op = op;
          b.words[i].el.style.opacity = op;
        }
      }
    });
  }

  var queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; update(); });
  }

  // Solo se escucha el scroll mientras algún bloque está en pantalla.
  var listening = false;
  var wordsIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      blocks.forEach(function (b) { if (b.el === e.target) b.active = e.isIntersecting; });
    });
    var any = blocks.some(function (b) { return b.active; });
    if (any && !listening) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      listening = true;
    } else if (!any && listening) {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      listening = false;
    }
    update();
  });

  // Estado inicial "apagado": se aplica recién con el primer scroll (o al
  // cargar ya scrolleado), siempre antes de que el texto llegue a la pantalla.
  // Hasta entonces el texto queda legible, sin palabras a medio contraste.
  var armed = false;
  function arm() {
    if (armed) return;
    armed = true;
    window.removeEventListener("scroll", arm);
    blocks.forEach(function (b) {
      if (b.active) return; // en pantalla: lo maneja update()
      b.words.forEach(function (w) { w.op = dim; w.el.style.opacity = dim; });
    });
  }
  if (window.scrollY > 0) arm();
  else window.addEventListener("scroll", arm, { passive: true });

  blocks.forEach(function (b) { wordsIO.observe(b.el); });
})();
