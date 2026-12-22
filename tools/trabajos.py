"""Prepara el material de la sección Trabajos.

fuentes/trabajos/NN-img-x.(png|jpg) ->  assets/trabajos/NN-img-x.avif + .jpg
  (las fuentes se borraron después de procesarlas: para sumar fotos, dejarlas
   ahí con el número de orden y volver a correr este script)
assets/trabajos/NN-video-x.mp4 ->  assets/trabajos/NN-video-x-poster.jpg
                                   (primer cuadro, vía tools/poster-video.swift)

Nunca agranda: si la fuente es chica, sale del mismo tamaño.
Uso: tools/.venv/bin/python tools/trabajos.py
"""
import glob, os, subprocess, tempfile
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "fuentes", "trabajos")
OUT = os.path.join(ROOT, "assets", "trabajos")
MAX_W = 1080          # ancho máximo servido (9:16 → 1080×1920)
AVIF_Q, JPG_Q = 55, 80


def export(im, base, avif=True):
    im = im.convert("RGB")
    if im.width > MAX_W:
        im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
    if avif:
        im.save(base + ".avif", quality=AVIF_Q, speed=4)
    im.save(base + ".jpg", quality=JPG_Q, optimize=True, progressive=True)
    kb = lambda p: os.path.getsize(p) // 1024
    sizes = (f"avif {kb(base + '.avif')}KB  " if avif else "") + f"jpg {kb(base + '.jpg')}KB"
    print(f"{os.path.basename(base)}: {im.width}x{im.height}  {sizes}")


for f in sorted(glob.glob(os.path.join(SRC, "*.png")) + sorted(glob.glob(os.path.join(SRC, "*.jpg")))):
    export(Image.open(f), os.path.join(OUT, os.path.splitext(os.path.basename(f))[0]))

for v in sorted(glob.glob(os.path.join(OUT, "*.mp4"))):
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, "f.png")
        subprocess.run(["swift", "-suppress-warnings", os.path.join(ROOT, "tools", "poster-video.swift"), v, png], check=True)
        # poster="" acepta una sola URL: JPG, que lo lee cualquier navegador
        export(Image.open(png), os.path.splitext(v)[0] + "-poster", avif=False)
