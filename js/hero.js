/* ==========================================================================
   Hero — intro, slideshow, textos que se encienden con la foto, pausa, menú.
   Lee window.HERO_CONFIG (js/config.js) y usa window.Encendido (js/encendido.js).

   Fases:  loading → logoOut → intro → hold ⇄ trans
   - loading: logo centrado mientras cargan tipografías y la primera foto.
   - logoOut: el logo centrado se apaga (CSS).
   - intro:   la foto se enciende desde negro; entran header y textos.
   - hold:    foto visible, con un acercamiento lento. Se prepara la siguiente.
   - trans:   efecto Encendido. El texto baja con la foto y se vuelve a encender
              letra por letra, en el orden en que se encienden las luces de la
              foto nueva (primero las letras que están sobre zonas claras).
   ========================================================================== */

(function () {
  "use strict";

  var cfg = window.HERO_CONFIG;
  var root = document.documentElement;
  var hero = document.querySelector("[data-hero]");
  if (!cfg || !hero || !cfg.slides || !cfg.slides.length) return;

  var slides = cfg.slides;
  var media = hero.querySelector("[data-hero-media]");
  var baseImg = hero.querySelector("[data-hero-image]");
  var canvas = hero.querySelector("[data-hero-canvas]");
  var wordEl = hero.querySelector("[data-hero-word]");
  var lettersWrap = wordEl.querySelector("[data-letters]");
  var glowWrap = wordEl.querySelector("[data-glow]");
  var wordLabel = wordEl.querySelector("[data-label]");
  var phraseEl = hero.querySelector("[data-hero-phrase]");
  var textBlock = hero.querySelector("[data-hero-text]");
  var pauseBtn = hero.querySelector("[data-hero-pause]");

  /* ---------- Tiempos (config en ms → segundos) ---------- */

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var T = reduceMotion ? cfg.reducedMotion : cfg.timing;
  var VISIBLE = T.visible / 1000;
  var TRANS = T.transition / 1000;
  var IGNITE = reduceMotion ? TRANS : cfg.intro.ignite / 1000;
  var LOGO_OUT = cfg.intro.logoOut / 1000;
  var OVERLAP = Math.min(cfg.intro.overlap, cfg.intro.logoOut) / 1000;
  var ZOOM = reduceMotion ? 0 : (cfg.timing.zoom || 0);
  var LIFE = TRANS + VISIBLE + TRANS;      // vida de una foto: entra, se ve, sale
  var TXT = cfg.text;
  var LETTER = TXT.letter / 1000;

  // Las transiciones CSS de la intro (logo, header) toman sus tiempos de config.
  root.style.setProperty("--intro-logo-out", cfg.intro.logoOut + "ms");
  root.style.setProperty("--intro-header-delay", Math.round(cfg.intro.logoOut - cfg.intro.overlap + IGNITE * 1000 * 0.45) + "ms");
  root.style.setProperty("--intro-stagger", cfg.intro.stagger + "ms");

  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function phase01(raw, range) { return clamp01((raw - range[0]) / (range[1] - range[0])); }

  /* ---------- Versiones de las fotos ---------- */

  // La primera foto la elige el navegador (<picture>). Las demás usan la misma versión y formato.
  var variant = "1920", ext = "jpg";

  function readVariant() {
    var m = /-(m|\d+)\.(avif|jpg)(\?|$)/.exec(baseImg.currentSrc || baseImg.src);
    if (m) { variant = m[1]; ext = m[2]; }
  }

  function srcFor(i) { return slides[i].image + "-" + variant + "." + ext; }

  /* ---------- Carga ---------- */

  var status = slides.map(function () { return "pending"; });   // "pending" | "loaded" | "error"
  var sources = slides.map(function () { return null; });       // ImageBitmap o <img> decodificado
  var useBitmaps = false;

  function loadSource(i) {
    var url = srcFor(i);

    function viaImg() {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.decoding = "async";
        img.alt = "";
        img.onload = function () { (img.decode ? img.decode() : Promise.resolve()).then(function () { resolve(img); }, function () { resolve(img); }); };
        img.onerror = reject;
        img.src = url;
      });
    }

    // ImageBitmap: el decodificado se hace fuera del hilo principal.
    if (useBitmaps && window.createImageBitmap && window.fetch && location.protocol !== "file:") {
      return fetch(url)
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then(function (b) { return createImageBitmap(b); })
        .catch(function (err) {
          if (err && /^\d+$/.test(err.message)) throw err; // 404 etc.: no reintentar
          return viaImg();
        });
    }
    return viaImg();
  }

  // De a una y en orden, para no competir con lo que se está viendo.
  function preloadFrom(i) {
    if (i >= slides.length) return;
    if (status[i] !== "pending") { preloadFrom(i + 1); return; }
    loadSource(i).then(function (src) {
      sources[i] = src;
      status[i] = "loaded";
      preloadFrom(i + 1);
    }, function () {
      status[i] = "error"; // se saltea
      if (window.console) console.warn("Hero: no se pudo cargar " + srcFor(i));
      preloadFrom(i + 1);
    });
  }

  function whenFirstImage() {
    return new Promise(function (resolve) {
      function done() {
        readVariant();
        if (baseImg.naturalWidth) {
          status[0] = "loaded";
          sources[0] = baseImg;
          (baseImg.decode ? baseImg.decode() : Promise.resolve()).then(resolve, resolve);
        } else {
          status[0] = "error";
          resolve();
        }
      }
      if (baseImg.complete) done();
      else {
        baseImg.addEventListener("load", done, { once: true });
        baseImg.addEventListener("error", done, { once: true });
      }
    });
  }

  function whenFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var faces = [
      'italic 400 1em "Instrument Serif"',
      '400 1em "Instrument Serif"',
      '400 1em "Instrument Sans"',
      '600 1em "Instrument Sans"'
    ];
    var all = Promise.all(faces.map(function (f) { return document.fonts.load(f); }));
    var timeout = new Promise(function (r) { setTimeout(r, cfg.intro.fontTimeout); });
    return Promise.race([all, timeout]).catch(function () {});
  }

  function whenMinTime() {
    var left = cfg.intro.minVisible - performance.now();
    return new Promise(function (r) { setTimeout(r, Math.max(0, left)); });
  }

  /* ---------- Brillo de cada foto (para ordenar el encendido de las letras) ---------- */

  var lumCache = {};

  // Grilla chica de luminancia de la foto (una vez por foto, en un momento tranquilo).
  function lumGrid(i) {
    if (lumCache[i] !== undefined) return lumCache[i];
    var src = sources[i];
    if (!src) return null;
    try {
      var w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
      var gw = 48, gh = Math.max(1, Math.round(gw * h / w));
      var c = document.createElement("canvas");
      c.width = gw; c.height = gh;
      var ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(src, 0, 0, gw, gh);
      var d = ctx.getImageData(0, 0, gw, gh).data;
      var L = new Float32Array(gw * gh);
      for (var k = 0; k < L.length; k++) L[k] = (d[k * 4] * 0.299 + d[k * 4 + 1] * 0.587 + d[k * 4 + 2] * 0.114) / 255;
      lumCache[i] = { w: gw, h: gh, L: L, ratio: w / h };
    } catch (e) {
      lumCache[i] = null; // p. ej. abierto como archivo: se usa un orden fijo
    }
    return lumCache[i];
  }

  // Luminancia de la foto i en un punto de la pantalla, con el mismo ajuste cover que el shader.
  function lumAt(grid, x, y, zoom) {
    var r = hero.getBoundingClientRect();
    var u = x / r.width, v = y / r.height;
    var rc = r.width / r.height;
    var sx = rc > grid.ratio ? 1 : rc / grid.ratio;
    var sy = rc > grid.ratio ? grid.ratio / rc : 1;
    u = (u - 0.5) * sx / zoom + 0.5;
    v = (v - 0.5) * sy / zoom + 0.5;
    var gx = Math.min(grid.w - 1, Math.max(0, Math.floor(u * grid.w)));
    var gy = Math.min(grid.h - 1, Math.max(0, Math.floor(v * grid.h)));
    return grid.L[gy * grid.w + gx];
  }

  /* ---------- Renderers: WebGL (Encendido) o fundido en DOM ---------- */

  var renderer = null;

  function createGLRenderer() {
    if (reduceMotion || !window.Encendido || !canvas) return null;
    var fx = window.Encendido.create(canvas, { maxDpr: cfg.maxDpr, onLost: fallbackToDOM });
    if (!fx) return null;
    var self = {
      gl: true,
      failed: false,
      prepare: function (i) {
        if (i === null || !sources[i] || self.failed) return;
        try {
          fx.setImage(i, sources[i]);
        } catch (err) {
          // Ej.: abierto como archivo (file://): Chrome no deja leer las fotos en WebGL.
          self.failed = true;
          fallbackToDOM();
        }
      },
      draw: function (a, b, p, za, zb) {
        self.prepare(a);
        self.prepare(b);
        if (self.failed) { renderer.draw(a, b, p, za, zb); return; }
        if (fx.draw(a, b, p, za, zb)) canvas.classList.add("is-active");
      },
      resize: function () { return fx.resize(); }
    };
    return self;
  }

  function createDOMRenderer() {
    var layers = { 0: baseImg };
    function layer(i) {
      if (i === null) return null;
      if (!layers[i] && sources[i]) {
        var el = sources[i];
        if (!(el instanceof HTMLImageElement)) {
          el = new Image(); // venía como ImageBitmap (antes de un fallback)
          el.src = srcFor(i);
        }
        el.className = "hero__layer hero__layer--stack";
        el.alt = "";
        el.setAttribute("aria-hidden", "true");
        media.insertBefore(el, canvas);
        layers[i] = el;
      }
      return layers[i] || null;
    }
    return {
      gl: false,
      prepare: function (i) { layer(i); },
      draw: function (a, b, p, za, zb) {
        var la = layer(a), lb = layer(b);
        for (var k in layers) {
          var el = layers[k];
          if (el === lb && b !== a) { el.style.opacity = p; el.style.zIndex = 2; el.style.transform = zb > 1 ? "scale(" + zb + ")" : ""; }
          else if (el === la) { el.style.opacity = 1; el.style.zIndex = 1; el.style.transform = za > 1 ? "scale(" + za + ")" : ""; }
          else { el.style.opacity = 0; el.style.zIndex = 0; }
        }
      },
      resize: function () { return false; }
    };
  }

  function fallbackToDOM() {
    canvas.classList.remove("is-active");
    renderer = createDOMRenderer();
    render();
  }

  /* ---------- Textos ---------- */

  var letters = [];   // { base, glow, start (0..1 dentro de la ventana) }

  function setText(i) {
    var s = slides[i];
    wordLabel.textContent = s.word;
    lettersWrap.textContent = "";
    glowWrap.textContent = "";
    letters = Array.from(s.word).map(function (ch) {
      var b = document.createElement("span");
      var g = document.createElement("span");
      b.textContent = g.textContent = ch;
      lettersWrap.appendChild(b);
      glowWrap.appendChild(g);
      return { base: b, glow: g, order: 0, op: -1, gl: -1 };
    });
    phraseEl.textContent = s.text;
    baseImg.alt = s.alt; // la <img> base describe la foto visible
  }

  // Orden de encendido: las letras sobre las zonas más claras de la foto i, primero.
  function orderLetters(i) {
    var n = letters.length;
    var grid = lumGrid(i);
    var heroRect = hero.getBoundingClientRect();
    var scored = letters.map(function (L, k) {
      var score;
      if (grid) {
        var r = L.base.getBoundingClientRect();
        score = lumAt(grid, r.left + r.width / 2 - heroRect.left, r.top + r.height / 2 - heroRect.top, 1);
      } else {
        score = ((k * 7 + i * 3) % n) / n; // sin datos de la foto: orden fijo salteado
      }
      return { k: k, score: score };
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    scored.forEach(function (s, rank) { letters[s.k].order = n > 1 ? rank / (n - 1) : 1; });
  }

  function setOp(item, el, key, v) {
    v = Math.round(v * 1000) / 1000;
    if (item[key] === v) return; // no escribir si no cambió
    item[key] = v;
    el.style.opacity = v;
  }

  function setBlock(v) {
    wordEl.style.opacity = v;
    phraseEl.style.opacity = v;
  }

  // Destello: sube rápido y se apaga.
  function glowPulse(u) {
    if (u <= 0 || u >= 1) return 0;
    return u < 0.3 ? easeOutCubic(u / 0.3) : 1 - easeInOutCubic((u - 0.3) / 0.7);
  }

  // Encendido de letras y frase dentro de una ventana de `seconds` segundos.
  // raw: progreso 0..1 de esa ventana. from: opacidad de partida (dim o 0).
  function textIn(raw, seconds, from) {
    var w = TXT.word, span = Math.min(1, LETTER / seconds) * 1;
    var win = w[1] - w[0];
    var lf = Math.min(span, win);  // duración de cada letra, en unidades de la ventana total
    for (var k = 0; k < letters.length; k++) {
      var L = letters[k];
      var start = w[0] + L.order * (win - lf);   // la última termina justo en w[1]
      var u = clamp01((raw - start) / lf);
      setOp(L, L.base, "op", reduceMotion ? 1 : from + (1 - from) * easeOutCubic(u));
      setOp(L, L.glow, "gl", reduceMotion ? 0 : glowPulse(u));
    }
    if (reduceMotion) {
      wordEl.style.opacity = from + (1 - from) * easeOutCubic(phase01(raw, w));
    }
    phraseEl.style.opacity = from + (1 - from) * easeOutCubic(phase01(raw, TXT.phrase));
  }

  function lettersTo(v) {
    for (var k = 0; k < letters.length; k++) {
      setOp(letters[k], letters[k].base, "op", v);
      setOp(letters[k], letters[k].glow, "gl", 0);
    }
  }

  /* ---------- Layout de textos ----------
     1) La frase reserva la altura de la más larga: así "#EventMakers" (y en
        mobile la palabra) no se mueven cuando cambia la cantidad de líneas.
     2) En desktop, la base del bloque de texto queda alineada a la base de la palabra. */

  function baselineGap(el) {
    var probe = document.createElement("span");
    probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    el.appendChild(probe);
    var gap = el.getBoundingClientRect().bottom - probe.getBoundingClientRect().bottom;
    el.removeChild(probe);
    return gap;
  }

  function layoutText() {
    var shown = phraseEl.textContent;
    phraseEl.style.minHeight = "";
    textBlock.style.marginBottom = "";

    var max = 0;
    for (var i = 0; i < slides.length; i++) {
      phraseEl.textContent = slides[i].text;
      max = Math.max(max, phraseEl.getBoundingClientRect().height);
    }
    phraseEl.textContent = shown;
    phraseEl.style.minHeight = Math.ceil(max) + "px";

    if (getComputedStyle(textBlock.parentNode).flexDirection === "row") {
      textBlock.style.marginBottom = (baselineGap(wordEl) - baselineGap(phraseEl)).toFixed(1) + "px";
    }
  }

  /* ---------- Estado y loop ---------- */

  var phase = "loading";   // "loading" | "logoOut" | "intro" | "hold" | "trans"
  var current = 0;
  var next = -1;
  var t = 0;               // segundos dentro de la fase (solo avanza si corre)
  var clock = 0;           // reloj total (solo avanza si corre)
  var born = {};           // momento en que cada foto empezó a entrar
  var swapped = false;
  var nextPrepared = false;

  function zoomOf(i) {
    if (!ZOOM || born[i] === undefined) return 1;
    return 1 + ZOOM * clamp01((clock - born[i]) / LIFE);
  }

  function findNext(from) {
    for (var k = 1; k < slides.length; k++) {
      var i = (from + k) % slides.length;
      if (status[i] === "error") continue;
      if (status[i] === "loaded") return i;
      return -1; // pendiente: esperamos para respetar el orden
    }
    return -1;
  }

  function render() {
    if (!renderer) return;
    var zc = zoomOf(current);
    if (phase === "loading" || phase === "logoOut") renderer.draw(null, current, 0, 1, 1);
    else if (phase === "intro") renderer.draw(null, current, easeInOutCubic(clamp01(t / IGNITE)), 1, zc);
    else if (phase === "trans") renderer.draw(current, next, easeInOutCubic(clamp01(t / TRANS)), zc, zoomOf(next));
    else renderer.draw(current, current, 0, zc, zc);
  }

  function step(dt) {
    t += dt;
    clock += dt;

    if (phase === "logoOut") {
      // Negro mientras el logo se apaga; la foto arranca un poco antes de que termine.
      if (t >= LOGO_OUT - OVERLAP) {
        t -= LOGO_OUT - OVERLAP;
        phase = "intro";
        born[current] = clock - t;
      } else {
        return;
      }
    }

    if (phase === "intro") {
      var r = clamp01(t / IGNITE);
      render();
      textIn(r, IGNITE, 0);
      if (r >= 1) {
        phase = "hold";
        t = 0;
        nextPrepared = false;
        root.classList.add("is-settled");
        preloadFrom(1);
        if (slides.length > 1) pauseBtn.hidden = false;
        clearTimeout(window.__heroFailsafe);
      }
      return;
    }

    if (phase === "hold") {
      // Con la foto en pantalla, se prepara la siguiente: textura en la GPU y su mapa de brillo.
      if (!nextPrepared && t >= VISIBLE * 0.35) {
        var up = findNext(current);
        if (up !== -1) { renderer.prepare(up); lumGrid(up); nextPrepared = true; }
      }
      if (t >= VISIBLE) {
        var n = findNext(current);
        if (n !== -1) {
          next = n;
          phase = "trans";
          t -= VISIBLE;
          swapped = false;
          born[next] = clock - t;
        } else {
          t = VISIBLE; // esperando que cargue la próxima
        }
      }
      if (phase === "hold") {
        if (ZOOM) render(); // acercamiento lento
        return;
      }
    }

    if (phase === "trans") {
      var raw = clamp01(t / TRANS);
      render();

      if (!swapped) {
        // Salida: palabra y frase bajan juntas, como la foto (no desaparecen).
        var f = easeInOutCubic(phase01(raw, TXT.out));
        var floor = reduceMotion ? 0 : TXT.dim;
        setBlock(1 - (1 - floor) * f);
        if (raw >= TXT.out[1]) {
          // Cambio de texto con todo bajo: las letras nuevas quedan "apagadas".
          setText(next);
          if (reduceMotion) { lettersTo(1); setBlock(0); }
          else { wordEl.style.opacity = 1; lettersTo(TXT.dim); phraseEl.style.opacity = TXT.dim; }
          orderLetters(next);
          swapped = true;
        }
      }
      if (swapped) textIn(raw, TRANS, reduceMotion ? 0 : TXT.dim);

      if (raw >= 1) {
        current = next;
        next = -1;
        phase = "hold";
        t = 0;
        nextPrepared = false;
        render();
      }
    }
  }

  var rafId = 0, last = 0, running = false;

  function frame(now) {
    rafId = 0;
    if (!running) return;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; // tope: sin saltos al volver de otra pestaña
    last = now;
    step(dt);
    rafId = requestAnimationFrame(frame);
  }

  var userPaused = false, inView = true, pageVisible = !document.hidden;

  function updateRunning() {
    var should = phase !== "loading" && (phase === "intro" || phase === "logoOut" || !userPaused) && inView && pageVisible;
    if (should === running) return;
    running = should;
    if (running) { last = 0; if (!rafId) rafId = requestAnimationFrame(frame); }
    else if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  /* ---------- Arranque ---------- */

  function begin() {
    if (status[0] !== "loaded") {
      var first = status.indexOf("loaded");
      if (first === -1) { reveal(); return; } // sin fotos: al menos mostrar el sitio
      current = first;
    }

    renderer = createGLRenderer() || createDOMRenderer();
    useBitmaps = renderer.gl;
    // El resto de las fotos se pide al terminar la intro (ver step): bajarlas
    // ahora competiría con la primera y retrasaría el primer pantallazo (LCP).

    setText(current);
    layoutText();
    orderLetters(current); // ahora, con el logo quieto, y no al arrancar la intro
    lettersTo(0);
    phraseEl.style.opacity = 0;
    if (reduceMotion) wordEl.style.opacity = 0;

    renderer.resize();
    renderer.prepare(current);
    born[current] = 0;
    render(); // negro

    // Doble rAF: el estado inicial se pinta antes de soltar la intro.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        reveal();
        phase = "logoOut";
        t = 0;
        updateRunning();
      });
    });
  }

  function reveal() {
    root.classList.remove("is-intro");
    root.classList.add("is-ready");
  }

  Promise.all([whenFirstImage(), whenFonts(), whenMinTime()]).then(begin);

  /* ---------- Controles y eventos ---------- */

  var LABEL_PAUSE = "Pausar presentación de fotos";
  var LABEL_PLAY = "Reproducir presentación de fotos";

  pauseBtn.addEventListener("click", function () {
    userPaused = !userPaused;
    pauseBtn.setAttribute("aria-label", userPaused ? LABEL_PLAY : LABEL_PAUSE);
    pauseBtn.classList.toggle("is-paused", userPaused);
    updateRunning();
  });

  document.addEventListener("visibilitychange", function () {
    pageVisible = !document.hidden;
    updateRunning();
  });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
      inView = heroVisible && !covered;
      updateRunning();
    }, { threshold: 0 });
    io.observe(hero);
  }

  // Sticky stack: el hero queda fijo debajo de la sección que sube.
  // Cuando lo tapa por completo, se pausa (sigue "en pantalla" para el IntersectionObserver).
  var firstPanel = document.querySelector(".panel");
  var covered = false;
  var coverQueued = false;
  function checkCovered() {
    coverQueued = false;
    var now = firstPanel.getBoundingClientRect().top <= 0;
    if (now === covered) return;
    covered = now;
    inView = !covered && heroVisible;
    updateRunning();
  }
  var heroVisible = true;
  if (firstPanel) {
    window.addEventListener("scroll", function () {
      if (coverQueued) return;
      coverQueued = true;
      requestAnimationFrame(checkCovered);
    }, { passive: true });
  }

  var resizeQueued = false;
  window.addEventListener("resize", function () {
    if (resizeQueued || phase === "loading") return;
    resizeQueued = true;
    requestAnimationFrame(function () {
      resizeQueued = false;
      layoutText();
      if (renderer && renderer.resize()) render();
    });
  });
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

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    if (label) label.textContent = open ? "Cerrar" : "Menú";
    document.documentElement.classList.toggle("menu-open", open);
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
