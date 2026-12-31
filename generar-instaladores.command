#!/bin/zsh -l
# Doble clic: guarda y sube todo a GitHub, genera los instaladores de Mac y Windows y los copia al disco externo.
# Uso opcional: ./generar-instaladores.command "mensaje para el commit"
cd "$(dirname "$0")" || exit 1
setopt null_glob
VOLUMENES="${VOLUMENES:-/Volumes}"
DESCARGAS="${DESCARGAS:-$HOME/Downloads}"
VERSION=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' apps/desktop/src-tauri/tauri.conf.json | head -1)
PENDIENTES=()

echo "\n=== Recer $VERSION ===\n"

# ---------- Disco externo ----------
# Se pregunta al principio, para poder dejarlo trabajando solo.
discos=()
for v in "$VOLUMENES"/*(N/); do
  [[ -w "$v" ]] && discos+=("$v")
done
DESTINO=""
if (( ${#discos} > 0 )); then
  echo "¿En qué disco copio los instaladores?"
  for i in {1..${#discos}}; do echo "  $i) ${discos[$i]:t}"; done
  echo "  0) No copiar"
  while true; do
    read "eleccion?Número y Enter: " || { eleccion=0; echo; }
    [[ "$eleccion" == <0-> ]] && (( eleccion <= ${#discos} )) && break
  done
  if (( eleccion > 0 )); then
    disco="${discos[$eleccion]}"
    # Si ya hay una carpeta con instaladores de Recer, se usa esa.
    anterior=$(find "$disco" -maxdepth 4 -name "Recer_*.dmg" -not -path "*/.*" -print 2>/dev/null | head -1)
    if [[ -n "$anterior" ]]; then DESTINO="${anterior:h}"; else DESTINO="$disco/Recer Studio - Instaladores"; fi
    echo "Se van a copiar en: $DESTINO"
  fi
fi
[[ -z "$DESTINO" ]] && PENDIENTES+=("No se copió nada al disco externo: conectalo y volvé a abrir este archivo.")

copiar() {
  [[ -z "$DESTINO" ]] && return
  mkdir -p "$DESTINO" && cp "$1" "$DESTINO/" && cmp -s "$1" "$DESTINO/${1:t}" \
    && echo "✅ Copiado al disco: ${1:t}" \
    || PENDIENTES+=("No se pudo copiar ${1:t} al disco externo.")
}

# ---------- Guardar y subir ----------
echo "\n--- Guardando y subiendo a GitHub ---"
SUBIDO=1
git add -A
if ! git diff --cached --quiet; then
  git commit -m "${1:-Cambios del $(date '+%d/%m/%Y %H:%M')}" || SUBIDO=0
fi
if (( SUBIDO )) && git push; then
  echo "✅ Todo subido a GitHub."
else
  SUBIDO=0
  PENDIENTES+=("No se pudo subir a GitHub: revisá el mensaje de más arriba.")
fi

# ---------- Windows (se compila en GitHub, mientras tanto se hace el de Mac) ----------
CORRIDA=""
CON_GH=0
MARCA=$(mktemp)
if (( SUBIDO )); then
  if command -v gh >/dev/null && gh auth status >/dev/null 2>&1; then
    CON_GH=1
    echo "\n--- Pidiendo a GitHub el instalador de Windows ---"
    previa=$(gh run list --workflow windows.yml --limit 1 --json databaseId --jq '.[0].databaseId // 0')
    if gh workflow run windows.yml; then
      for i in {1..12}; do
        sleep "${ESPERA:-5}"
        ultima=$(gh run list --workflow windows.yml --limit 1 --json databaseId --jq '.[0].databaseId // 0')
        [[ "$ultima" != "$previa" ]] && { CORRIDA="$ultima"; break; }
      done
    fi
    [[ -z "$CORRIDA" ]] && PENDIENTES+=("GitHub no empezó a generar el instalador de Windows.")
  else
    echo "\n--- Instalador de Windows ---"
    echo "Se abre GitHub en el navegador. Tocá «Run workflow» y después el botón verde «Run workflow»."
    open "https://github.com/JuanBrath/registro-de-obras/actions/workflows/windows.yml"
  fi
else
  PENDIENTES+=("El instalador de Windows no se generó, porque se hace con lo que está subido a GitHub.")
fi

# ---------- Mac ----------
echo "\n--- Generando el instalador de Mac (tarda varios minutos) ---"
DMG="$PWD/apps/desktop/src-tauri/target/universal-apple-darwin/release/bundle/dmg/Recer_${VERSION}_universal.dmg"
if pnpm install --frozen-lockfile && (cd apps/desktop && pnpm tauri build --target universal-apple-darwin --bundles app,dmg) && [[ "$DMG" -nt "$MARCA" ]]; then
  echo "✅ Instalador de Mac: $DMG"
  copiar "$DMG"
else
  PENDIENTES+=("El instalador de Mac no se generó: revisá los mensajes de más arriba.")
fi

# ---------- Traer el de Windows ----------
WIN="$PWD/apps/desktop/src-tauri/target/instalador-windows"
if [[ -n "$CORRIDA" ]]; then
  echo "\n--- Esperando el instalador de Windows ---"
  rm -rf "$WIN"
  if gh run watch "$CORRIDA" --exit-status >/dev/null && gh run download "$CORRIDA" --name Recer-Windows --dir "$WIN"; then
    :
  else
    PENDIENTES+=("El instalador de Windows falló en GitHub.")
  fi
elif (( SUBIDO && ! CON_GH )); then
  echo "\n--- Esperando el instalador de Windows ---"
  echo "Cuando GitHub termine (tilde verde), entrá en esa ejecución y descargá «Recer-Windows», abajo en Artifacts."
  read "x?Cuando se haya descargado, volvé acá y tocá Enter: "
  rm -rf "$WIN"
  zips=("$DESCARGAS"/Recer-Windows*.zip(Nom))
  # Safari puede descomprimirlo solo y dejar una carpeta.
  carpetas=("$DESCARGAS"/Recer-Windows*(N/om))
  if (( ${#zips} )) && [[ "${zips[1]}" -nt "$MARCA" ]]; then
    mkdir -p "$WIN" && unzip -qo "${zips[1]}" -d "$WIN"
  elif (( ${#carpetas} )) && [[ "${carpetas[1]}" -nt "$MARCA" ]]; then
    mkdir -p "$WIN" && cp -R "${carpetas[1]}/." "$WIN/"
  else
    PENDIENTES+=("No encontré «Recer-Windows» entre las descargas de hoy.")
  fi
fi
for f in "$WIN"/**/*.(exe|msi)(N); do
  [[ -n "$CORRIDA" ]] || (( SUBIDO && ! CON_GH )) || break
  echo "✅ Instalador de Windows: ${f:t}"
  copiar "$f"
done
rm -f "$MARCA"

# ---------- Resumen ----------
echo "\n=== Resumen ==="
if (( ${#PENDIENTES} )); then
  for p in $PENDIENTES; do echo "⚠️ $p"; done
else
  echo "✅ Listo: subido a GitHub, y los instaladores de Mac y Windows copiados en el disco."
fi
[[ -n "$DESTINO" && -d "$DESTINO" ]] && open "$DESTINO"
echo "Podés cerrar esta ventana."
