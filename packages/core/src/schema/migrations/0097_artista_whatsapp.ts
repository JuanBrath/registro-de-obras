import type { Migration } from "./0001_init.js";

export const migration0097ArtistaWhatsapp: Migration = {
  name: "0097_artista_whatsapp",
  sql: `
ALTER TABLE artista ADD COLUMN whatsapp TEXT;
`,
};
