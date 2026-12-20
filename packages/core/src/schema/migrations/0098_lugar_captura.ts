import type { Migration } from "./0001_init.js";

// Lugar donde se hizo la toma (ej. "Ushuaia, Tierra del Fuego"): texto libre, solo para fotografía.
export const migration0098LugarCaptura: Migration = {
  name: "0098_lugar_captura",
  // Una versión anterior la aplicó con el número 0097.
  equivalentes: ["0097_lugar_captura"],
  sql: `
ALTER TABLE obra_fotografia ADD COLUMN lugar_captura TEXT;
`,
};
