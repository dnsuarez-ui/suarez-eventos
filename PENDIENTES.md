# Pendientes

- [ ] **Formulario de contacto**: ponerlo a andar cuando haya dominio.
      Hoy es un placeholder: `js/contact.js` frena el envío. Elegir servicio /
      endpoint y reemplazar ahí el `preventDefault` por el envío real
      (+ estados de enviando / enviado / error).
- [x] **Footer – "Designed by menda"**: linkearlo a la web de menda.
      En `index.html` (comentario `PENDIENTE` en el footer): cambiar el
      `<span class="site-footer__credit">` por un `<a>` con la URL,
      `target="_blank" rel="noopener"`, y sumar en `css/footer.css`
      `.site-footer__credit:hover { opacity: 1; }` + `:focus-visible`.
- [x] **Favicon**: `assets/favicon/` (ico, PNG 192 y apple-touch-icon).
- [x] **Imagen para compartir**: `assets/og.png` (1200×630). Se ve al compartir
      recién cuando el sitio esté publicado en suarezeventos.com.
- [ ] **Dominio con o sin www**: hoy canonical, Open Graph, datos de
      LocalBusiness, `robots.txt` y `sitemap.xml` apuntan a
      `https://suarezeventos.com/`. Si va con www, cambiarlo en esos lugares.
- [ ] **Cuando el cliente dé el OK para Google**: en `index.html` borrar
      `<meta name="robots" content="noindex">` (línea marcada NOINDEX). Además
      confirmar que la raíz de producción *no* tenga el `X-Robots-Tag: noindex`
      de staging, actualizar `<lastmod>` del sitemap y enviar el sitemap en
      Google Search Console.
- [ ] **Fotos finales del hero** (las actuales son provisorias): cuando el
      cliente las pase, generar las versiones con `bash tools/fotos-hero.sh` y
      revisar el recorte mobile (`-m`) de cada una: detrás de la palabra y la
      frase tiene que quedar una zona oscura. Hoy "Lanzamientos" en mobile no
      se lee (palabra ~1,1:1, frase ~2,7:1; mínimo 3:1 y 4,5:1) y
      "Experiencias" está justa.
