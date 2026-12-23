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
- [x] **Dominio**: `suarezeventos.com` principal; `www` redirige a la principal.
- [ ] **Pasaje a producción** (en curso). El código ya está listo: sin
      `noindex` en el HTML; `suarez-eventos.vercel.app` (y el staging de
      menda) siguen con `X-Robots-Tag: noindex`; sitemap 2026-12-23.
      Dominio (revisado 2026-12-23): registrado en DonWeb, DNS en Hostmar
      (`ns3/ns4.hostmar.com`), con mail propio (MX `mail` y `mx1`). Por eso
      **no** se cambian los nameservers: solo se editan registros en Hostmar.
      1. Vercel → proyecto suarez-eventos → Settings → Domains: agregar
         `suarezeventos.com` (principal) y `www.suarezeventos.com`
         (redirige a la principal).
      2. En Hostmar, zona DNS de suarezeventos.com:
         - registro A de `suarezeventos.com` (@): cambiar `200.58.111.93`
           por la IP que indique Vercel;
         - borrar el AAAA de `suarezeventos.com` (`2800:6c0:2::c:268`), si
           no, quien navegue por IPv6 sigue viendo el sitio viejo;
         - `www`: CNAME al valor que indique Vercel;
         - no tocar `mail`, `mx1`, `ftp`, MX ni el TXT de SPF.
      3. Esperar a que Vercel marque los dominios como "Valid
         Configuration" (genera el certificado HTTPS solo).
      4. Verificar en vivo: sitio nuevo con y sin www, sin `noindex`,
         `/index.html` → `/`, formulario.
      5. Google Search Console: agregar la propiedad y enviar el sitemap.
      6. No dar de baja el hosting de Hostmar hasta confirmar con el cliente
         que no usa mails @suarezeventos.com (y el DNS sigue estando ahí).
      Sitio viejo (revisado 2026-12-22): una sola página, sin robots.txt ni
      sitemap. Su única URL de página es `/index.html` (redirigida). Sus
      anclas `#trabajos` y `#contacto` existen igual en el nuevo. Las fotos
      viejas (`/images/*.jpg`) quedan en 404, que es lo correcto.
      Analytics: el sitio nuevo no lleva analytics propio (decisión);
      alcanza con los datos de Vercel.
- [x] **Contenido aprobado por el cliente (2026-12-23)**: imágenes, videos y
      textos quedan como están, sin más cambios. Las fotos actuales del hero
      pasan a ser las definitivas. Queda aceptado que en mobile "Lanzamientos"
      tiene poco contraste (palabra ~1,1:1, frase ~2,7:1) y "Experiencias"
      está justa.
