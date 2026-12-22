/* ==========================================================================
   Encendido — transición WebGL entre dos fotos.
   Solo render: no sabe nada de slides, textos ni tiempos.

   Uso:
     var fx = Encendido.create(canvas, { maxDpr: 2, onLost: fn });
     fx.setImage(key, source);   // sube la textura (HTMLImageElement o ImageBitmap ya decodificados)
     fx.draw(keyA, keyB, p, zA, zB); // p de 0 a 1, ya con easing. keyA = null → parte de negro
                                    // zA/zB: acercamiento de cada foto (1 = sin zoom)
     fx.resize();                // ajusta el canvas a su tamaño en pantalla
   Devuelve null si el navegador no soporta WebGL.
   ========================================================================== */

(function () {
  "use strict";

  var VERT = [
    "attribute vec2 aPos;",
    "void main() { gl_Position = vec4(aPos, 0.0, 1.0); }"
  ].join("\n");

  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform sampler2D uA;",
    "uniform sampler2D uB;",
    "uniform vec2 uRes;",    // tamaño del canvas en px
    "uniform vec2 uSizeA;",  // tamaño de la foto A
    "uniform vec2 uSizeB;",  // tamaño de la foto B
    "uniform float p;",      // progreso 0..1 (con easing)
    "uniform float uZoomA;", // acercamiento de cada foto (1 = cover exacto)
    "uniform float uZoomB;",

    // Ajuste tipo object-fit: cover, centrado. Las texturas se suben sin voltear:
    // se invierte la y acá (así funciona igual con <img> y con ImageBitmap).
    "vec2 cover(vec2 uv, vec2 img, float zoom) {",
    "  float rc = uRes.x / uRes.y;",
    "  float ri = img.x / img.y;",
    "  vec2 s = rc > ri ? vec2(1.0, ri / rc) : vec2(rc / ri, 1.0);",
    "  vec2 c = (uv - 0.5) * s / zoom + 0.5;",
    "  return vec2(c.x, 1.0 - c.y);",
    "}",
    "vec3 ta(vec2 uv) { return texture2D(uA, cover(uv, uSizeA, uZoomA)).rgb; }",
    "vec3 tb(vec2 uv) { return texture2D(uB, cover(uv, uSizeB, uZoomB)).rgb; }",

    // Value noise + fbm de 3 octavas (resultado en 0..0.875)
    "float hash(vec2 q) {",
    "  q = fract(q * vec2(123.34, 456.21));",
    "  q += dot(q, q + 45.32);",
    "  return fract(q.x * q.y);",
    "}",
    "float noise(vec2 q) {",
    "  vec2 i = floor(q);",
    "  vec2 f = fract(q);",
    "  vec2 w = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), w.x),",
    "             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), w.x), w.y);",
    "}",
    "float fbm(vec2 q) {",
    "  float v = 0.0;",
    "  float a = 0.5;",
    "  for (int k = 0; k < 3; k++) { v += a * noise(q); q *= 2.0; a *= 0.5; }",
    "  return v;",
    "}",

    "void main() {",
    "  vec2 u = gl_FragCoord.xy / uRes;",
    // Foto quieta (entre transiciones): solo la actual, sin ruido ni segunda textura.
    "  if (p <= 0.0) { gl_FragColor = vec4(ta(u), 1.0); return; }",
    // La siguiente foto se enciende por luminancia: primero las luces, después los medios tonos.
    "  vec3 b = tb(u);",
    "  float L = dot(b, vec3(.299, .587, .114));",
    "  float th = 1.2 - p * 1.75;",
    "  float m = smoothstep(th, th + .2, L + (fbm(u * 6.) - .4) * .12);",
    // La foto actual baja de intensidad.
    "  vec3 a = ta(u) * (1. - smoothstep(0., .6, p) * .8);",
    // Brillo extra en el borde del encendido, que se apaga al final.
    "  vec3 c = mix(a, b, m) + b * m * (1. - m) * 1.2 * (1. - p);",
    "  gl_FragColor = vec4(c, 1.0);",
    "}"
  ].join("\n");

  var MAX_CACHED = 3; // texturas en memoria a la vez (actual, siguiente y una de margen)

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error("Encendido: error de shader: " + log);
    }
    return sh;
  }

  function sizeOf(source) {
    return {
      w: source.naturalWidth || source.width || 0,
      h: source.naturalHeight || source.height || 0
    };
  }

  function create(canvas, options) {
    options = options || {};
    var maxDpr = options.maxDpr || 2;

    var gl = null;
    try {
      var attrs = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: "high-performance" };
      gl = canvas.getContext("webgl", attrs) || canvas.getContext("experimental-webgl", attrs);
    } catch (e) { gl = null; }
    if (!gl) return null;

    var program, loc = {};
    try {
      program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error("Encendido: error de link: " + gl.getProgramInfoLog(program));
      }
    } catch (err) {
      if (window.console) console.warn(err.message);
      return null;
    }

    gl.useProgram(program);
    ["uA", "uB", "uRes", "uSizeA", "uSizeB", "uZoomA", "uZoomB", "p"].forEach(function (n) {
      loc[n] = gl.getUniformLocation(program, n);
    });
    gl.uniform1i(loc.uA, 0);
    gl.uniform1i(loc.uB, 1);

    // Un triángulo que cubre toda la pantalla
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    function params() {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    // Textura negra de 1 px: el "antes" del encendido de la intro.
    var black = { tex: gl.createTexture(), w: 1, h: 1, used: 0 };
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, black.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
    params();

    var maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
    var cache = {};   // key -> { tex, w, h, used }
    var useCounter = 0;
    var lost = false;

    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      lost = true;
      cache = {};
      if (typeof options.onLost === "function") options.onLost();
    }, false);

    function evict(keep) {
      var keys = Object.keys(cache);
      while (keys.length > MAX_CACHED) {
        var oldest = null;
        keys.forEach(function (k) {
          if (keep.indexOf(k) !== -1) return;
          if (oldest === null || cache[k].used < cache[oldest].used) oldest = k;
        });
        if (oldest === null) break;
        gl.deleteTexture(cache[oldest].tex);
        delete cache[oldest];
        keys = Object.keys(cache);
      }
    }

    // Sube una foto ya decodificada. Si ya está en memoria no hace nada.
    function setImage(key, source) {
      if (lost) return;
      key = String(key);
      if (cache[key]) { cache[key].used = ++useCounter; return; }

      var s = sizeOf(source);
      if (!s.w || !s.h) return;

      var upload = source;
      if (Math.max(s.w, s.h) > maxTex) {
        // Solo en GPUs muy limitadas: se reduce al máximo que soporta.
        var k = maxTex / Math.max(s.w, s.h);
        var c = document.createElement("canvas");
        c.width = Math.floor(s.w * k);
        c.height = Math.floor(s.h * k);
        c.getContext("2d").drawImage(source, 0, 0, c.width, c.height);
        upload = c;
      }

      var tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2); // unidad de trabajo, no pisa A ni B
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, upload);
      params();

      cache[key] = { tex: tex, w: s.w, h: s.h, used: ++useCounter };
      evict([key]);
    }

    function has(key) {
      return !!cache[String(key)];
    }

    function resize() {
      var r = canvas.getBoundingClientRect();
      var d = Math.min(window.devicePixelRatio || 1, maxDpr);
      var w = Math.max(1, Math.round(r.width * d));
      var h = Math.max(1, Math.round(r.height * d));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        return true;
      }
      return false;
    }

    function draw(keyA, keyB, progress, zoomA, zoomB) {
      if (lost) return false;
      var A = keyA === null ? black : cache[String(keyA)];
      var B = cache[String(keyB)] || A;
      if (!A || !B) return false;
      A.used = B.used = ++useCounter;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, A.tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, B.tex);
      gl.uniform2f(loc.uRes, canvas.width, canvas.height);
      gl.uniform2f(loc.uSizeA, A.w, A.h);
      gl.uniform2f(loc.uSizeB, B.w, B.h);
      gl.uniform1f(loc.uZoomA, zoomA || 1);
      gl.uniform1f(loc.uZoomB, zoomB || 1);
      gl.uniform1f(loc.p, Math.max(0, Math.min(1, progress)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    }

    resize();

    return {
      setImage: setImage,
      has: has,
      draw: draw,
      resize: resize,
      isLost: function () { return lost; }
    };
  }

  window.Encendido = { create: create };
})();
