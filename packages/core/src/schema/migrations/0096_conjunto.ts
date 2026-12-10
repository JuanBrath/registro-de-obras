import type { Migration } from "./0001_init.js";

// "conjunto": la obra formada por varias piezas (díptico, tríptico, políptico) que se venden juntas. Es un JSON
// con el formato, las medidas de cada pieza y cómo se disponen. Vacío = obra de una sola pieza.
export const migration0096Conjunto: Migration = {
  name: "0096_conjunto",
  sql: `
ALTER TABLE obra ADD COLUMN conjunto TEXT;
`,
};
