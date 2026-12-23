// Formulario de contacto → mail a Suarez Eventos, vía Resend (https://resend.com).
// Función de Vercel (Node, sin dependencias). Misma base que el formulario de menda.agency.
//
// Variables de entorno en el proyecto de Vercel:
//   RESEND_API_KEY  (obligatoria) la clave de la cuenta de Resend de menda.
//   CONTACT_FROM    (opcional) remitente; tiene que ser de un dominio verificado en Resend.
//                   Por defecto "Suarez Eventos web <formulario@menda.agency>".
//                   Cuando se verifique suarezeventos.com, cambiarla acá sin tocar código.
//   CONTACT_TO      (opcional) casilla que recibe. Por defecto suarezeventosmdp@gmail.com.
//
// El mail llega con "Responder a" = quien escribió: se contesta directo desde Gmail.
// Antispam: un campo oculto que solo completan los bots y un tiempo mínimo de llenado.
// A los bots se les responde "ok" igual, para que no aprendan nada.

const TO = process.env.CONTACT_TO || "suarezeventosmdp@gmail.com";
const FROM = process.env.CONTACT_FROM || "Suarez Eventos web <formulario@menda.agency>";
const MIN_FILL_MS = 3000;
// Staging (www.menda.agency/projects/suarez-eventos/, por rewrite), producción y previews de Vercel
const ALLOWED_ORIGIN = /^https:\/\/((www\.)?menda\.agency|(www\.)?suarezeventos\.com|[a-z0-9-]+\.vercel\.app)$/;

// Mismos topes que los maxlength del formulario (index.html)
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const oneLine = (v) => v.replace(/\s+/g, " ");

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false }); }
  // Los navegadores siempre mandan Origin en un POST: sin él (curl, scripts) no se acepta.
  const origin = req.headers.origin;
  if (!origin || !ALLOWED_ORIGIN.test(origin)) return res.status(403).json({ ok: false });

  const b = req.body && typeof req.body === "object" ? req.body : {};
  if (str(b.sitio_web, 200) || !(Number(b.t) >= MIN_FILL_MS)) return res.status(200).json({ ok: true });

  const nombre = oneLine(str(b.nombre, 200));
  const email = str(b.email, 320);
  const telefono = oneLine(str(b.telefono, 50));
  const mensaje = str(b.mensaje, 5000);
  if (!nombre || !mensaje || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false });

  const key = process.env.RESEND_API_KEY;
  if (!key) { console.error("contact: falta RESEND_API_KEY"); return res.status(500).json({ ok: false }); }

  const text = [
    mensaje,
    "",
    "—",
    `Nombre: ${nombre}`,
    `Email: ${email}`,
    `Teléfono: ${telefono || "(no lo dejó)"}`,
    "",
    "Enviado desde el formulario de suarezeventos.com. Respondé este mail para contestarle.",
  ].join("\n");

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: email,
        subject: `Consulta web — ${nombre}`,
        text,
      }),
    });
    if (!r.ok) { console.error("contact: resend", r.status, await r.text()); return res.status(502).json({ ok: false }); }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("contact:", e);
    return res.status(502).json({ ok: false });
  }
};
