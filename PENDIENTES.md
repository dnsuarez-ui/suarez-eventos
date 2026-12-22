# Pendientes

- [ ] **Formulario de contacto**: ponerlo a andar cuando haya dominio.
      Hoy es un placeholder: `js/contact.js` frena el envío. Elegir servicio /
      endpoint y reemplazar ahí el `preventDefault` por el envío real
      (+ estados de enviando / enviado / error).
- [ ] **Footer – "Designed by menda"**: linkearlo a la web de menda.
      En `index.html` (comentario `PENDIENTE` en el footer): cambiar el
      `<span class="site-footer__credit">` por un `<a>` con la URL,
      `target="_blank" rel="noopener"`, y sumar en `css/footer.css`
      `.site-footer__credit:hover { opacity: 1; }` + `:focus-visible`.
- [ ] **Favicon**: falta el isotipo. En `index.html` reemplazar
      `<link rel="icon" href="data:,">` (comentario `PENDIENTE`). Ideal: un SVG
      + `apple-touch-icon` PNG de 180×180.
- [ ] **Imagen para compartir** (1200×630): guardarla como `assets/og.jpg` y
      descomentar las etiquetas `og:image` / `twitter:image` en `index.html`.
- [ ] **Dominio con o sin www**: hoy canonical, Open Graph, datos de
      LocalBusiness, `robots.txt` y `sitemap.xml` apuntan a
      `https://suarezeventos.com/`. Si va con www, cambiarlo en esos lugares.
- [ ] **Al publicar en producción**: confirmar que la raíz *no* tenga el
      `X-Robots-Tag: noindex` de staging, y actualizar `<lastmod>` del sitemap.
- [ ] **Fotos finales del hero** (las actuales son provisorias): cuando el
      cliente las pase, generar las versiones con `bash tools/fotos-hero.sh` y
      revisar el recorte mobile (`-m`) de cada una: detrás de la palabra y la
      frase tiene que quedar una zona oscura. Hoy "Lanzamientos" en mobile no
      se lee (palabra ~1,1:1, frase ~2,7:1; mínimo 3:1 y 4,5:1) y
      "Experiencias" está justa.
