import type { Migration } from "./0001_init.js";

// Versión en inglés, opcional, de las notas y del statement de la obra (igual que "bio_en" del artista, 0055).
// Si se genera un informe en inglés y el campo está vacío, se usa el texto en español tal cual.
export const migration0094ObraTextosIngles: Migration = {
  name: "0094_obra_textos_ingles",
  sql: `
ALTER TABLE obra ADD COLUMN notas_en TEXT;
ALTER TABLE obra ADD COLUMN statement_en TEXT;

INSERT INTO texto_ayuda (field_key, texto_es, texto_en) VALUES
  ('notas_obra_en', 'Version en ingles de las notas, opcional. Si se genera un informe en ingles y este campo esta vacio, se usan las notas en espanol tal cual.', 'Optional English version of the notes. If a report is generated in English and this field is empty, the Spanish notes are used as-is.'),
  ('statement_en', 'Version en ingles del statement, opcional. Si se genera un informe en ingles y este campo esta vacio, se usa el statement en espanol tal cual.', 'Optional English version of the statement. If a report is generated in English and this field is empty, the Spanish statement is used as-is.');
`,
};
