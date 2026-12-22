#!/bin/bash
# Genera las versiones web de las fotos del hero (ver tools/fotos-hero.py).
# La primera vez crea un entorno de Python aislado en tools/.venv con Pillow.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -x .venv/bin/python ]; then
  echo "Creando entorno (solo la primera vez)…"
  python3 -m venv .venv
  .venv/bin/pip install -q --upgrade pip
  .venv/bin/pip install -q "pillow>=11.2"
fi

.venv/bin/python fotos-hero.py
