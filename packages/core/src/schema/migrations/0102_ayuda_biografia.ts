import type { Migration } from "./0001_init.js";

// El campo pasa a llamarse "Biografía" (antes "Biografía corta"): puede ser breve o larga.
export const migration0102AyudaBiografia: Migration = {
  name: "0102_ayuda_biografia",
  sql: `
UPDATE texto_ayuda SET
  texto_es = 'Quién es, dónde trabaja y sus hitos principales. Puede ser breve o extensa.',
  texto_en = 'Who they are, where they work, and their main milestones. It can be short or long.'
WHERE field_key = 'artista_bio_corta';
`,
};
