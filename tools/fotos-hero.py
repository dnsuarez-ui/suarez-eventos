"""
Genera las versiones web de las fotos del hero.

    bash tools/fotos-hero.sh        (crea el entorno la primera vez y corre este script)

Entrada:  fuentes/hero/<archivo>.jpg        foto original, lo más grande posible
Salida:   assets/hero/<nombre>-1280|1920|2560.avif|jpg   horizontal, desktop
          assets/hero/<nombre>-m.avif|jpg                vertical 9:16, mobile

Para agregar una foto: sumala a FOTOS con su "foco" horizontal (0 = borde
izquierdo, 0.5 = centro, 1 = borde derecho), que centra el recorte de mobile.
Después agregá la slide en js/config.js.
"""
from pathlib import Path
from PIL import Image, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
SRC = RAIZ / "fuentes" / "hero"
OUT = RAIZ / "assets" / "hero"

ANCHOS = (1280, 1920, 2560)     # deben coincidir con imageWidths en js/config.js
MOBILE = (1080, 1920)           # recorte vertical 9:16
AVIF_Q = 55                     # 0-100 (libavif); 55 rinde muy bien en fotos
JPG_Q = 78

FOTOS = [
    # archivo fuente,             nombre de salida,        foco horizontal
    ("hero-1-Bodas.jpg",          "hero-1-bodas",          0.50),
    ("hero-2-Convenciones.jpg",   "hero-2-convenciones",   0.40),
    ("hero-3-Lanzamientos.jpg",   "hero-3-lanzamientos",   0.60),
    ("hero-4-Celebraciones.jpg",  "hero-4-celebraciones",  0.50),
    ("hero-5-Fiestas.jpg",        "hero-5-fiestas",        0.47),
    ("hero-6-Experiencias.jpg",   "hero-6-experiencias",   0.50),
    ("hero-7-Shows.jpg",          "hero-7-shows",          0.45),
]


def guardar(img, base):
    img.save(f"{base}.avif", quality=AVIF_Q, speed=4, subsampling="4:2:0")
    img.save(f"{base}.jpg", quality=JPG_Q, optimize=True, progressive=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for archivo, nombre, foco in FOTOS:
        src = SRC / archivo
        img = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        W, H = img.size

        # Desktop: tres anchos, nunca más grande que el original
        for ancho in ANCHOS:
            a = min(ancho, W)
            out = img if a == W else img.resize((a, round(H * a / W)), Image.LANCZOS)
            guardar(out, OUT / f"{nombre}-{ancho}")

        # Mobile: recorte 9:16 a toda la altura, centrado en el foco
        cw = min(W, round(H * 9 / 16))
        ch = round(cw * 16 / 9)
        x = min(max(round(foco * W - cw / 2), 0), W - cw)
        y = (H - ch) // 2
        crop = img.crop((x, y, x + cw, y + ch))
        if ch > MOBILE[1]:
            crop = crop.resize(MOBILE, Image.LANCZOS)
        guardar(crop, OUT / f"{nombre}-m")

        aviso = "  (original chico: conviene uno de 2560 px o más)" if W < 2560 else ""
        print(f"✓ {nombre}  {W}×{H}  foco {foco}{aviso}")

    for ext in ("avif", "jpg"):
        total = sum(p.stat().st_size for p in OUT.glob(f"*.{ext}"))
        print(f"{ext.upper()} total: {total / 1024 / 1024:.1f} MB")


if __name__ == "__main__":
    main()
