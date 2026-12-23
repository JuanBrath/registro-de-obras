import type { Migration } from "./0001_init.js";

// Tres cambios juntos (SQLite no permite modificar un CHECK, asi que se reconstruyen venta, ejemplar y obra, igual que 0027/0029/0039):
// - La venta tambien puede ser un "obsequio" (se comporta igual que la donacion).
// - Una copia (y una obra sin serie) puede quedar en estado "donada" u "obsequiada".
// - Los costos (impresion, enmarcado, peana, embalaje, transporte, seguro) pasan a la copia de la serie, no a la venta.
//   Lo que ya estaba cargado en ventas existentes se copia a la copia vendida.
export const migration0099ObsequioCostosCopia: Migration = {
  name: "0099_obsequio_costos_copia",
  sql: `
CREATE TABLE venta_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id INTEGER NOT NULL REFERENCES obra(id) ON DELETE RESTRICT,
  ejemplar_id INTEGER REFERENCES ejemplar(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL DEFAULT 'venta' CHECK (tipo IN ('venta', 'reserva', 'donacion', 'obsequio')),
  comprador_nombre TEXT NOT NULL,
  comprador_contacto TEXT,
  comprador_email TEXT,
  comprador_telefono TEXT,
  fecha_venta TEXT NOT NULL,
  lugar_venta TEXT,
  valor_venta REAL NOT NULL,
  moneda TEXT NOT NULL DEFAULT 'ARS' CHECK (moneda IN ('ARS', 'USD', 'EUR')),
  aplica_comision INTEGER NOT NULL DEFAULT 0,
  porcentaje_comision REAL,
  monto_comision REAL,
  monto_neto_artista REAL,
  numero_certificado INTEGER UNIQUE,
  ruta_certificado_pdf TEXT,
  fecha_registro TEXT NOT NULL DEFAULT (datetime('now'))
, cliente_id INTEGER REFERENCES cliente(id) ON DELETE SET NULL, iva_porcentaje REAL, iva_monto REAL, precio_lista REAL, motivo_descuento TEXT, tipo_cambio REAL, retenciones_monto REAL, aranceles_monto REAL, costo_enmarcado REAL, costo_peana REAL, costo_embalaje REAL, costo_transporte REAL, costo_seguro REAL, estado_pago TEXT CHECK (estado_pago IS NULL OR estado_pago IN ('pagado','pendiente','en_cuotas')), metodo_pago TEXT, fecha_cobro TEXT, estado_liquidacion TEXT CHECK (estado_liquidacion IS NULL OR estado_liquidacion IN ('pendiente','liquidado','comprobante_emitido')), droit_suite_aplica INTEGER NOT NULL DEFAULT 0, droit_suite_porcentaje REAL, droit_suite_monto REAL, direccion_entrega TEXT, ciudad_entrega TEXT, pais_entrega TEXT, confidencial INTEGER NOT NULL DEFAULT 0, clausula_reventa TEXT, asesor_venta TEXT, sena_monto REAL, sena_moneda TEXT);

INSERT INTO venta_new (id, obra_id, ejemplar_id, tipo, comprador_nombre, comprador_contacto, comprador_email, comprador_telefono, fecha_venta, lugar_venta, valor_venta, moneda, aplica_comision, porcentaje_comision, monto_comision, monto_neto_artista, numero_certificado, ruta_certificado_pdf, fecha_registro, cliente_id, iva_porcentaje, iva_monto, precio_lista, motivo_descuento, tipo_cambio, retenciones_monto, aranceles_monto, costo_enmarcado, costo_peana, costo_embalaje, costo_transporte, costo_seguro, estado_pago, metodo_pago, fecha_cobro, estado_liquidacion, droit_suite_aplica, droit_suite_porcentaje, droit_suite_monto, direccion_entrega, ciudad_entrega, pais_entrega, confidencial, clausula_reventa, asesor_venta, sena_monto, sena_moneda)
SELECT id, obra_id, ejemplar_id, tipo, comprador_nombre, comprador_contacto, comprador_email, comprador_telefono, fecha_venta, lugar_venta, valor_venta, moneda, aplica_comision, porcentaje_comision, monto_comision, monto_neto_artista, numero_certificado, ruta_certificado_pdf, fecha_registro, cliente_id, iva_porcentaje, iva_monto, precio_lista, motivo_descuento, tipo_cambio, retenciones_monto, aranceles_monto, costo_enmarcado, costo_peana, costo_embalaje, costo_transporte, costo_seguro, estado_pago, metodo_pago, fecha_cobro, estado_liquidacion, droit_suite_aplica, droit_suite_porcentaje, droit_suite_monto, direccion_entrega, ciudad_entrega, pais_entrega, confidencial, clausula_reventa, asesor_venta, sena_monto, sena_moneda FROM venta;

DROP TABLE venta;
ALTER TABLE venta_new RENAME TO venta;
CREATE INDEX idx_venta_obra ON venta(obra_id);

CREATE TABLE ejemplar_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id INTEGER NOT NULL REFERENCES obra(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('edicion','prueba_artista')),
  indice INTEGER NOT NULL,
  total_ediciones INTEGER NOT NULL,
  numero TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'disponible' CHECK (estado IN ('disponible','en_stock','vendida','reservada','exhibicion','consignacion','destruida','descartada','en_produccion','coleccion_autor','donada','obsequiada')),
  venta_id INTEGER REFERENCES venta(id) ON DELETE SET NULL,
  fecha_impresion TEXT,
  soporte_impresion TEXT,
  ubicacion_actual TEXT,
  dimensiones TEXT,
  tipo_enmarcado TEXT,
  tamano_final_enmarcado TEXT,
  notas TEXT,
  tipo_impresion TEXT,
  taller_impresion TEXT, precio_venta REAL, moneda_venta TEXT, tipo_tintas TEXT, ubicacion_firma TEXT, sello_seco_holograma TEXT, fecha_limite TEXT, coa_numero TEXT, coa_emisor TEXT, coa_fecha TEXT, valor_seguro REAL, moneda_seguro TEXT, vidrio_proteccion_frontal TEXT, sistema_cuelgue TEXT, coa_sistema_seguridad TEXT, informe_conservacion TEXT, dimensiones_soporte_completo TEXT, peso TEXT, tipo_firma TEXT, clasificacion_prueba_especial TEXT, instrucciones_manipulacion TEXT, adhesivos_montaje TEXT, inscripciones_anotaciones TEXT,
  moneda_costos TEXT, costo_impresion REAL, costo_enmarcado REAL, costo_peana REAL, costo_embalaje REAL, costo_transporte REAL, costo_seguro REAL,
  UNIQUE (obra_id, tipo, indice)
);

INSERT INTO ejemplar_new (id, obra_id, tipo, indice, total_ediciones, numero, estado, venta_id, fecha_impresion, soporte_impresion, ubicacion_actual, dimensiones, tipo_enmarcado, tamano_final_enmarcado, notas, tipo_impresion, taller_impresion, precio_venta, moneda_venta, tipo_tintas, ubicacion_firma, sello_seco_holograma, fecha_limite, coa_numero, coa_emisor, coa_fecha, valor_seguro, moneda_seguro, vidrio_proteccion_frontal, sistema_cuelgue, coa_sistema_seguridad, informe_conservacion, dimensiones_soporte_completo, peso, tipo_firma, clasificacion_prueba_especial, instrucciones_manipulacion, adhesivos_montaje, inscripciones_anotaciones)
SELECT id, obra_id, tipo, indice, total_ediciones, numero, estado, venta_id, fecha_impresion, soporte_impresion, ubicacion_actual, dimensiones, tipo_enmarcado, tamano_final_enmarcado, notas, tipo_impresion, taller_impresion, precio_venta, moneda_venta, tipo_tintas, ubicacion_firma, sello_seco_holograma, fecha_limite, coa_numero, coa_emisor, coa_fecha, valor_seguro, moneda_seguro, vidrio_proteccion_frontal, sistema_cuelgue, coa_sistema_seguridad, informe_conservacion, dimensiones_soporte_completo, peso, tipo_firma, clasificacion_prueba_especial, instrucciones_manipulacion, adhesivos_montaje, inscripciones_anotaciones FROM ejemplar;

DROP TABLE ejemplar;
ALTER TABLE ejemplar_new RENAME TO ejemplar;
CREATE INDEX idx_ejemplar_obra ON ejemplar(obra_id);

CREATE TABLE obra_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  categoria_obra TEXT NOT NULL CHECK (categoria_obra IN ('Fotografia','Pintura','Escultura','ObraGrafica','Dibujo','TextilCeramica','NuevosMedios')),
  artista_id INTEGER NOT NULL REFERENCES artista(id) ON DELETE RESTRICT,
  miniatura_path TEXT,
  imagen_alta_resolucion_path TEXT,
  estado TEXT NOT NULL DEFAULT 'disponible' CHECK (estado IN ('disponible','en_stock','vendida','reservada','exhibicion','consignacion','destruida','descartada','en_produccion','coleccion_autor','donada','obsequiada')),
  ubicacion_fisica_actual TEXT,
  es_seriada INTEGER NOT NULL DEFAULT 0,
  fecha_alta_sistema TEXT NOT NULL DEFAULT (datetime('now')),
  tags TEXT,
  calificacion INTEGER NOT NULL DEFAULT 0
, codigo_inventario TEXT, subtitulo TEXT, anio_periodo TEXT, regimen_ingreso TEXT, historial_procedencia_exhibiciones TEXT, notas TEXT, statement TEXT, sin_limite INTEGER NOT NULL DEFAULT 0, ruta_lightroom TEXT, en_lightroom TEXT CHECK (en_lightroom IN ('si', 'no')), notas_en TEXT, statement_en TEXT, conjunto TEXT);

INSERT INTO obra_new (id, titulo, categoria_obra, artista_id, miniatura_path, imagen_alta_resolucion_path, estado, ubicacion_fisica_actual, es_seriada, fecha_alta_sistema, tags, calificacion, codigo_inventario, subtitulo, anio_periodo, regimen_ingreso, historial_procedencia_exhibiciones, notas, statement, sin_limite, ruta_lightroom, en_lightroom, notas_en, statement_en, conjunto)
SELECT id, titulo, categoria_obra, artista_id, miniatura_path, imagen_alta_resolucion_path, estado, ubicacion_fisica_actual, es_seriada, fecha_alta_sistema, tags, calificacion, codigo_inventario, subtitulo, anio_periodo, regimen_ingreso, historial_procedencia_exhibiciones, notas, statement, sin_limite, ruta_lightroom, en_lightroom, notas_en, statement_en, conjunto FROM obra;

DROP TABLE obra;
ALTER TABLE obra_new RENAME TO obra;
CREATE INDEX idx_obra_artista ON obra(artista_id);

-- Los costos que antes se cargaban en la venta pasan a la copia vendida (ahora se cargan en la serie).
UPDATE ejemplar SET
  moneda_costos = (SELECT venta.moneda FROM venta WHERE venta.id = ejemplar.venta_id),
  costo_enmarcado = (SELECT venta.costo_enmarcado FROM venta WHERE venta.id = ejemplar.venta_id),
  costo_peana = (SELECT venta.costo_peana FROM venta WHERE venta.id = ejemplar.venta_id),
  costo_embalaje = (SELECT venta.costo_embalaje FROM venta WHERE venta.id = ejemplar.venta_id),
  costo_transporte = (SELECT venta.costo_transporte FROM venta WHERE venta.id = ejemplar.venta_id),
  costo_seguro = (SELECT venta.costo_seguro FROM venta WHERE venta.id = ejemplar.venta_id)
WHERE ejemplar.venta_id IS NOT NULL
  AND EXISTS (SELECT 1 FROM venta WHERE venta.id = ejemplar.venta_id
    AND (venta.costo_enmarcado IS NOT NULL OR venta.costo_peana IS NOT NULL OR venta.costo_embalaje IS NOT NULL
      OR venta.costo_transporte IS NOT NULL OR venta.costo_seguro IS NOT NULL));

-- Las donaciones ya registradas pasan de "vendida" a "donada" en su copia (y en la obra sin serie).
UPDATE ejemplar SET estado = 'donada'
WHERE estado = 'vendida' AND venta_id IN (SELECT id FROM venta WHERE tipo = 'donacion');

UPDATE obra SET estado = 'donada'
WHERE estado = 'vendida' AND es_seriada = 0 AND sin_limite = 0
  AND EXISTS (SELECT 1 FROM venta WHERE venta.obra_id = obra.id AND venta.tipo = 'donacion');

UPDATE venta SET costo_enmarcado = NULL, costo_peana = NULL, costo_embalaje = NULL, costo_transporte = NULL, costo_seguro = NULL
WHERE EXISTS (SELECT 1 FROM ejemplar WHERE ejemplar.venta_id = venta.id AND ejemplar.moneda_costos IS NOT NULL);
`,
};
