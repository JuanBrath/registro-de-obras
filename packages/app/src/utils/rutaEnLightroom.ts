/** Valor del campo "Incluido en Lightroom Classic" de una obra: "" es sin elegir. */
export type EnLightroom = "" | "si" | "no";

/**
 * La ruta del archivo original de una obra marcada como incluida en Lightroom Classic, o null. Solo en ese caso se
 * ofrece el acceso "LrC".
 */
export function rutaEnLightroom(obra: { ubicacion_fisica_actual: string | null; en_lightroom: string | null }): string | null {
  return obra.en_lightroom === "si" ? obra.ubicacion_fisica_actual || null : null;
}
