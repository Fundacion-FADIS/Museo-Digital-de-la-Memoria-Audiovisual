#!/usr/bin/env bash
# Borra fotos que la página ya NO usa (~32 MB). Revisado en dic. 2026:
#  · las JPG de assets/images/Imagenes/Seccion 1…7 (la sala usa sus versiones .webp; Seccion 1/foto1.jpg no la usa nadie)
#  · las 2 JPG de Sala 3/Comercio (ahora son .webp)
#  · assets/images/Gemini_Generated_Image_hxp9ydhxp9ydhxp9.jpg (nadie la menciona)
# Córrelo desde la raíz del proyecto:   bash herramientas/borrar-sin-uso.sh
# Antes de borrar te muestra la lista y te pregunta.
set -e
cd "$(dirname "$0")/.."
lista=()
while IFS= read -r -d '' f; do lista+=("$f"); done < <(find "assets/images/Imagenes" -path "*Seccion*" -iname "*.jpg" -print0)
for f in "assets/images/Imagenes/Sala 3/Comercio/foto1.jpg" "assets/images/Imagenes/Sala 3/Comercio/foto2.jpg" "assets/images/Gemini_Generated_Image_hxp9ydhxp9ydhxp9.jpg"; do
  [ -f "$f" ] && lista+=("$f")
done
if [ ${#lista[@]} -eq 0 ]; then echo "No hay nada que borrar."; exit 0; fi
printf '%s\n' "${lista[@]}"
echo "Son ${#lista[@]} archivos ($(du -ch "${lista[@]}" | tail -1 | cut -f1))."
read -r -p "¿Borrarlos? (s/n) " r
[ "$r" = "s" ] || [ "$r" = "S" ] || { echo "No se borró nada."; exit 0; }
rm -- "${lista[@]}"
echo "Listo."
