import type { Migration } from "./0001_init.js";

// Ventas pasa a arrancar con el año en curso y a mostrar los resultados al entrar.
export const migration0103AyudaVentasAnio: Migration = {
  name: "0103_ayuda_ventas_anio",
  sql: `
UPDATE texto_ayuda SET
  texto_es = 'Estas fechas vienen precargadas (el año en curso). Cambialas por el rango que quieras consultar y después tocá Buscar.',
  texto_en = 'These dates come pre-filled (the current year). Change them to the range you want to check and then tap Search.'
WHERE field_key = 'ventas_fechas';
`,
};
