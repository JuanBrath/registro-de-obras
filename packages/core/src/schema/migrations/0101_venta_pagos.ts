import type { Migration } from "./0001_init.js";

// Forma de pago de la venta: al contado o en cuotas, con un registro por cada pago (seña, pago suelto o cuota).
// Lo ya cargado se conserva: la seña de las reservas y las ventas con estado "pagado" o "pendiente" pasan a tener su
// registro. Las que estaban "en cuotas" quedan sin registros porque no se guardaba cuántas eran: se completan al editarlas.
export const migration0101VentaPagos: Migration = {
  name: "0101_venta_pagos",
  sql: `
CREATE TABLE venta_pago (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venta_id INTEGER NOT NULL REFERENCES venta(id) ON DELETE CASCADE,
  orden INTEGER NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('sena', 'pago', 'cuota')),
  vencimiento TEXT,
  monto REAL NOT NULL,
  moneda TEXT NOT NULL CHECK (moneda IN ('ARS', 'USD', 'EUR')),
  equivalente REAL,
  medio TEXT,
  cobrado INTEGER NOT NULL DEFAULT 0,
  fecha_cobro TEXT,
  referencia TEXT
);
CREATE INDEX idx_venta_pago_venta ON venta_pago(venta_id);

ALTER TABLE venta ADD COLUMN modalidad_pago TEXT CHECK (modalidad_pago IS NULL OR modalidad_pago IN ('contado', 'cuotas'));
ALTER TABLE venta ADD COLUMN frecuencia_cuotas TEXT;
ALTER TABLE venta ADD COLUMN recargo_porcentaje REAL;

INSERT INTO venta_pago (venta_id, orden, tipo, monto, moneda, cobrado, fecha_cobro)
SELECT id, 0, 'sena', sena_monto, COALESCE(sena_moneda, moneda), 1, fecha_venta
FROM venta WHERE sena_monto > 0;

INSERT INTO venta_pago (venta_id, orden, tipo, monto, moneda, medio, cobrado, fecha_cobro)
SELECT id, 1, 'pago',
  MAX(0, valor_venta - CASE WHEN sena_monto > 0 AND COALESCE(sena_moneda, moneda) = moneda THEN sena_monto ELSE 0 END),
  moneda, NULLIF(TRIM(metodo_pago), ''), CASE estado_pago WHEN 'pagado' THEN 1 ELSE 0 END,
  CASE estado_pago WHEN 'pagado' THEN COALESCE(fecha_cobro, fecha_venta) END
FROM venta WHERE tipo IN ('venta', 'reserva') AND estado_pago IN ('pagado', 'pendiente');

UPDATE venta SET modalidad_pago = CASE estado_pago WHEN 'en_cuotas' THEN 'cuotas' ELSE 'contado' END
WHERE tipo IN ('venta', 'reserva') AND estado_pago IS NOT NULL;

UPDATE texto_ayuda SET
  texto_es = 'Dinero que el comprador adelanta para reservar la obra o para cerrar la venta. Se descuenta del total: el resto se paga al contado o en cuotas.',
  texto_en = 'Money the buyer pays in advance to reserve the artwork or close the sale. It is deducted from the total: the rest is paid in full or in installments.'
WHERE field_key = 'sena_monto';

INSERT INTO texto_ayuda (field_key, texto_es, texto_en) VALUES
  ('modalidad_pago', 'Al contado: un pago por el total (o por lo que falta después de la seña). Con Agregar otro pago se puede repartir, por ejemplo parte en efectivo y parte con tarjeta. En cuotas: se abre un registro por cada cuota, con su vencimiento e importe.', 'Paid in full: one payment for the total (or for what is left after the deposit). Use Add another payment to split it, for example part in cash and part by card. Installments: one record is opened for each installment, with its due date and amount.'),
  ('recargo_financiacion', 'Interés que paga el comprador por financiar. Se suma a las cuotas (no a la seña) y no cambia el valor de venta, la comisión ni los reportes.', 'Interest the buyer pays for financing. It is added to the installments (not to the deposit) and does not change the sale amount, the commission or the reports.'),
  ('pago_equivalente', 'Si este pago se hizo en una moneda distinta a la de la venta, cuánto cancela en la moneda de la venta. Por ejemplo, una cuota de USD 100 pagada en pesos.', 'If this payment was made in a currency other than the currency of the sale, how much it settles in the currency of the sale. For example, a USD 100 installment paid in pesos.');
`,
};
