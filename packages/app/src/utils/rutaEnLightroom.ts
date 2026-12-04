/**
 * La ruta del archivo original de una obra si se sabe que está en Lightroom (la mandó el complemento), o null. Solo en
 * ese caso se ofrece el acceso "LrC".
 */
export function rutaEnLightroom(obra: { ubicacion_fisica_actual: string | null; ruta_lightroom?: string | null }): string | null {
  const ruta = obra.ubicacion_fisica_actual;
  return ruta && ruta === obra.ruta_lightroom ? ruta : null;
}
