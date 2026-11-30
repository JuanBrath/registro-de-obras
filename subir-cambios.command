#!/bin/zsh -l
# Doble clic: guarda (commit) lo que haya pendiente y lo sube a GitHub.
cd "$(dirname "$0")"
git add -A
if ! git diff --cached --quiet; then
  git commit -m "Cambios del $(date '+%d/%m/%Y %H:%M')"
fi
git push && echo "\n✅ Listo: todo subido a GitHub." || echo "\n⚠️ No se pudo subir. Revisá el mensaje de arriba."
echo "Podés cerrar esta ventana."
