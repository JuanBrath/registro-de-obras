import type { Migration } from "./0001_init.js";

// Propuestas de enmarcado de cada obra. "config" es un JSON con las elecciones (marco, color, paspartú,
// medida…) para poder volver a verlas y cambiarlas; "fondo_path" es la imagen propia del fondo, si se cargó.
export const migration0095Enmarcado: Migration = {
  name: "0095_enmarcado",
  sql: `
CREATE TABLE enmarcado (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id INTEGER NOT NULL REFERENCES obra(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  config TEXT NOT NULL,
  fondo_path TEXT,
  elegido INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_enmarcado_obra ON enmarcado(obra_id);
`,
};
