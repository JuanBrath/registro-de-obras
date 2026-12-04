/**
 * La ruta del archivo original de una obra si se sabe que está en Lightroom (la mandó el complemento), o null. Solo en
 * ese caso se ofrece el acceso "LrC".
 */
export function rutaEnLightroom(obra: { ubicacion_fisica_actual: string | null; ruta_lightroom?: string | null }): string | null {
  const ruta = obra.ubicacion_fisica_actual;
  return ruta && ruta === obra.ruta_lightroom ? ruta : null;
}

/**
 * Columna "ruta_lightroom" para las consultas de obras: el archivo original cuenta como de Lightroom si lo mandó el
 * complemento, o si el "software de edición" de la obra nombra a Lightroom (lo traen los datos del propio archivo, o
 * se escribió a mano), por ejemplo "Adobe Photoshop Lightroom Classic 15.5" o "Lightroom Classic / Photoshop".
 */
export const SQL_RUTA_LIGHTROOM = `CASE WHEN obra.ruta_lightroom = obra.ubicacion_fisica_actual
  OR EXISTS (SELECT 1 FROM obra_fotografia lr WHERE lr.obra_id = obra.id AND lr.software_edicion LIKE '%lightroom%')
  THEN obra.ubicacion_fisica_actual END AS ruta_lightroom`;
