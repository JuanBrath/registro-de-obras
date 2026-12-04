import type { Migration } from "./0001_init.js";

// "en_lightroom": el campo "Incluido en Lightroom Classic" de la obra: 'si', 'no' o vacío (sin elegir). Se completa solo
// cuando la obra llega desde Lightroom y, si no, lo elige el usuario. El acceso "LrC" depende de este campo; reemplaza a
// "ruta_lightroom" (0092), que queda sin uso. Arrancan en 'si' solo las obras que ya se sabía que habían llegado de ahí.
export const migration0093ObraEnLightroom: Migration = {
  name: "0093_obra_en_lightroom",
  sql: `
ALTER TABLE obra ADD COLUMN en_lightroom TEXT CHECK (en_lightroom IN ('si', 'no'));
UPDATE obra SET en_lightroom = 'si' WHERE ruta_lightroom = ubicacion_fisica_actual;
`,
};
