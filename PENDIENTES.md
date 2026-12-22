# Pendientes

- [ ] **Formulario de contacto: activar el envío.** El código ya está
      (`api/contact.js` + `js/contact.js`, mismo esquema que menda.agency).
      Falta configurar:
      1. En Resend (cuenta de menda): verificar el dominio `menda.agency`
         (cargar en el DNS los registros que da Resend) y crear una API key.
      2. En el proyecto de Vercel de este sitio → Settings → Environment
         Variables: `RESEND_API_KEY` = esa clave (Production y Preview).
         Opcionales: `CONTACT_FROM` (por defecto
         `Suarez Eventos web <formulario@menda.agency>`) y `CONTACT_TO`
         (por defecto `suarezeventosmdp@gmail.com`).
      3. Redeploy y probar el formulario en staging: tiene que llegar el mail
         a la casilla, con "Responder a" = quien escribió.
      4. Más adelante: verificar `suarezeventos.com` en Resend y cambiar
         `CONTACT_FROM` a una casilla del dominio (llega mejor, sin tocar
         código).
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
      Hoy el sitio viejo responde en las dos sin redirigir; en Vercel cargar
      ambos dominios y que uno redirija al otro.
- [ ] **Pasaje a producción** (hoy en suarezeventos.com está el sitio viejo,
      en otro hosting con Apache). Respetar este orden: publicar con el
      `noindex` puesto saca al negocio de Google.
      1. El cliente aprueba el sitio nuevo.
      2. En `index.html` borrar `<meta name="robots" content="noindex">`
         (línea marcada NOINDEX) y actualizar `<lastmod>` del sitemap.
      3. Conectar el dominio en Vercel (apuntar el DNS) y confirmar que la
         raíz no tenga el `X-Robots-Tag: noindex` de staging.
      4. Probar que `https://suarezeventos.com/index.html` redirija a `/`
         (redirección ya armada en `vercel.json`).
      5. Enviar el sitemap en Google Search Console.
      Sitio viejo (revisado 2026-12-22): una sola página, sin robots.txt ni
      sitemap. Su única URL de página es `/index.html` (redirigida). Sus
      anclas `#trabajos` y `#contacto` existen igual en el nuevo. Las fotos
      viejas (`/images/*.jpg`) quedan en 404, que es lo correcto. Tenía Google
      Analytics viejo (UA-150330400-1, ya discontinuado). Decisión: el sitio
      nuevo no lleva analytics propio; alcanza con los datos de Vercel.
- [ ] **Fotos finales del hero** (las actuales son provisorias): cuando el
      cliente las pase, generar las versiones con `bash tools/fotos-hero.sh` y
      revisar el recorte mobile (`-m`) de cada una: detrás de la palabra y la
      frase tiene que quedar una zona oscura. Hoy "Lanzamientos" en mobile no
      se lee (palabra ~1,1:1, frase ~2,7:1; mínimo 3:1 y 4,5:1) y
      "Experiencias" está justa.
