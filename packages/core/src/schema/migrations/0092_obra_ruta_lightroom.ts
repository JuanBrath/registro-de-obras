import type { Migration } from "./0001_init.js";

// "ruta_lightroom": el archivo original que se sabe que está en Lightroom, porque lo mandó el complemento. El acceso
// "LrC" aparece solo si coincide con la ubicación actual del archivo original (si se elige otro a mano, deja de
// coincidir). Las obras que ya se habían cargado desde Lightroom se reconocen por el software de edición que anota esa carga.
export const migration0092ObraRutaLightroom: Migration = {
  name: "0092_obra_ruta_lightroom",
  sql: `
ALTER TABLE obra ADD COLUMN ruta_lightroom TEXT;
UPDATE obra SET ruta_lightroom = ubicacion_fisica_actual
WHERE ubicacion_fisica_actual IS NOT NULL
  AND id IN (SELECT obra_id FROM obra_fotografia WHERE software_edicion = 'Adobe Lightroom Classic');
`,
};
