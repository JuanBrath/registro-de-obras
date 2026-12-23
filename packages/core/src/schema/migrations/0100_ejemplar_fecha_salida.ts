import type { Migration } from "./0001_init.js";

// Fecha en que una copia salio sin una operacion registrada (descartada o destruida, o cargada directamente como
// vendida/donada/obsequiada al dar de alta la obra). Las que salieron con una venta, donacion u obsequio usan la
// fecha de esa operacion. Lo ya cargado queda sin fecha: no se guardaba, y se puede completar editando la copia.
export const migration0100EjemplarFechaSalida: Migration = {
  name: "0100_ejemplar_fecha_salida",
  sql: `
ALTER TABLE ejemplar ADD COLUMN fecha_salida TEXT;

INSERT INTO texto_ayuda (field_key, texto_es, texto_en) VALUES
  ('fecha_salida_ejemplar', 'Fecha en que la copia se descartó, se destruyó o salió de tu registro. Se usa para ubicarla en el reporte de Ventas.', 'Date when the copy was discarded, destroyed or left your records. It is used to place it in the Sales report.');
`,
};
