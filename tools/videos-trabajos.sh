#!/bin/sh
# Comprime los videos de Trabajos para la web.
#   fuentes/trabajos/videos/NN-video-x.(mp4|webm)  ->  assets/trabajos/NN-video-x.mp4  (H.264, todos los navegadores)
#                                                       assets/trabajos/NN-video-x.webm (AV1, más liviano: Chrome, Firefox, Edge, Safari con chip AV1)
# 720×1280, sin audio, índice al principio (arranca antes de bajar todo).
# Las fuentes se borraron después de procesarlas: para sumar videos, dejarlos en
# fuentes/trabajos/videos/ con el número de orden y volver a correr este script.
# Uso: FFMPEG=/ruta/a/ffmpeg sh tools/videos-trabajos.sh
set -e
FFMPEG="${FFMPEG:-ffmpeg}"
cd "$(dirname "$0")/.."
SRC=fuentes/trabajos/videos
OUT=assets/trabajos
VF="scale=720:1280:flags=lanczos,setsar=1,format=yuv420p"

for f in "$SRC"/[0-9][0-9]-video-*.mp4 "$SRC"/[0-9][0-9]-video-*.webm; do
  [ -e "$f" ] || continue
  name=$(basename "$f"); name="${name%.*}"
  case "$name" in *-completo) continue ;; esac
  # si hay .webm (corte elegido) y .mp4 con el mismo nombre, manda el .webm
  case "$f" in *.mp4) [ -e "$SRC/$name.webm" ] && continue ;; esac
  echo "== $name"
  "$FFMPEG" -v error -y -i "$f" -an -vf "$VF" -c:v libx264 -preset slow -crf 26 -profile:v high \
    -movflags +faststart "$OUT/$name.mp4"
  "$FFMPEG" -v error -y -i "$f" -an -vf "$VF" -c:v libsvtav1 -preset 5 -crf 40 -g 120 \
    "$OUT/$name.webm"
  ls -l "$OUT/$name.mp4" "$OUT/$name.webm" | awk '{printf "   %s  %.2f MB\n", $9, $5/1048576}'
done
