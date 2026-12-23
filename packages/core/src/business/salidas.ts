import type { DatabaseAdapter } from "../adapters/DatabaseAdapter.js";
import type { EstadoLiquidacion, Moneda } from "../models/venta.js";

/** Formas en que una copia sale definitivamente: con una operacion registrada o porque se dio de baja. */
export const TIPOS_SALIDA = ["vendida", "donada", "obsequiada", "descartada", "destruida"] as const;
export type TipoSalida = (typeof TIPOS_SALIDA)[number];

export function esTipoSalida(estado: string): estado is TipoSalida {
  return (TIPOS_SALIDA as readonly string[]).includes(estado);
}

export interface SalidaRow {
  /** Unica en el listado: la salida puede venir de una venta o de una copia. */
  clave: string;
  tipo: TipoSalida;
  /** null: la copia salio sin que se guardara cuando. */
  fecha: string | null;
  artista: string;
  obra: string;
  serie: string | null;
  tecnica: string | null;
  asesor_venta: string | null;
  /** null: salida sin una operacion registrada (no hay importe). */
  valor_venta: number | null;
  moneda: Moneda | null;
  monto_comision: number | null;
  monto_neto_artista: number | null;
  costos_asociados: number;
  estado_liquidacion: EstadoLiquidacion | null;
  droit_suite_monto: number | null;
}

export interface FiltrosSalidas {
  desde: string;
  hasta: string;
  clienteId?: number | null;
  artistaId?: number | null;
  tecnica?: string | null;
  asesor?: string | null;
  estadoLiquidacion?: EstadoLiquidacion | null;
}

const COSTOS_COPIA = `COALESCE(ejemplar.costo_impresion,0) + COALESCE(ejemplar.costo_enmarcado,0) + COALESCE(ejemplar.costo_peana,0)
  + COALESCE(ejemplar.costo_embalaje,0) + COALESCE(ejemplar.costo_transporte,0) + COALESCE(ejemplar.costo_seguro,0)`;

const TECNICA = "COALESCE(obra_fotografia.tecnica, obra_detalle.tecnica)";

/** La copia no tiene una venta, reserva, donacion ni obsequio que ya la represente en el listado. */
const COPIA_SIN_OPERACION = `ejemplar.estado IN ('vendida','donada','obsequiada','descartada','destruida')
  AND NOT EXISTS (SELECT 1 FROM venta WHERE venta.id = ejemplar.venta_id OR venta.ejemplar_id = ejemplar.id)`;

/** Condicion sobre `obra`: tuvo al menos una salida (para armar las listas de los filtros). */
export const SQL_OBRA_CON_SALIDAS = `(
  EXISTS (SELECT 1 FROM venta WHERE venta.obra_id = obra.id AND venta.tipo <> 'reserva')
  OR EXISTS (SELECT 1 FROM ejemplar WHERE ejemplar.obra_id = obra.id AND ${COPIA_SIN_OPERACION})
)`;

/**
 * Todas las salidas del periodo, por fecha: ventas, donaciones y obsequios registrados, mas las copias descartadas,
 * destruidas o marcadas como salidas sin una operacion. Las que no tienen fecha se incluyen siempre, al final, para
 * que no queden ocultas. No incluye reservas ni salidas transitorias (exhibicion, consignacion).
 */
export async function consultarSalidas(db: Pick<DatabaseAdapter, "query">, filtros: FiltrosSalidas): Promise<SalidaRow[]> {
  const comunes: string[] = [];
  const paramsComunes: unknown[] = [];
  if (filtros.artistaId) {
    comunes.push("artista.id = ?");
    paramsComunes.push(filtros.artistaId);
  }
  if (filtros.tecnica) {
    comunes.push(`${TECNICA} = ?`);
    paramsComunes.push(filtros.tecnica);
  }

  const deVenta = [...comunes];
  const paramsVenta = [...paramsComunes];
  if (filtros.clienteId) {
    deVenta.push("venta.cliente_id = ?");
    paramsVenta.push(filtros.clienteId);
  }
  if (filtros.asesor) {
    deVenta.push("venta.asesor_venta = ?");
    paramsVenta.push(filtros.asesor);
  }
  if (filtros.estadoLiquidacion) {
    // Solo las ventas se liquidan; una venta sin estado elegido cuenta como pendiente.
    deVenta.push("venta.tipo = 'venta' AND COALESCE(venta.estado_liquidacion, 'pendiente') = ?");
    paramsVenta.push(filtros.estadoLiquidacion);
  }
  const y = (condiciones: string[]) => condiciones.map((c) => ` AND ${c}`).join("");

  const operaciones = await db.query<SalidaRow>(
    `SELECT 'venta-' || venta.id as clave,
            CASE venta.tipo WHEN 'donacion' THEN 'donada' WHEN 'obsequio' THEN 'obsequiada' ELSE 'vendida' END as tipo,
            venta.fecha_venta as fecha, artista.nombre_completo as artista, obra.titulo as obra, ejemplar.numero as serie,
            ${TECNICA} as tecnica, venta.asesor_venta, venta.valor_venta, venta.moneda,
            venta.monto_comision, venta.monto_neto_artista,
            COALESCE(venta.costo_enmarcado,0) + COALESCE(venta.costo_peana,0) + COALESCE(venta.costo_embalaje,0)
              + COALESCE(venta.costo_transporte,0) + COALESCE(venta.costo_seguro,0) + ${COSTOS_COPIA} as costos_asociados,
            venta.estado_liquidacion, venta.droit_suite_monto
     FROM venta
     JOIN obra ON obra.id = venta.obra_id
     JOIN artista ON artista.id = obra.artista_id
     LEFT JOIN ejemplar ON ejemplar.id = venta.ejemplar_id
     LEFT JOIN obra_detalle ON obra_detalle.obra_id = obra.id
     LEFT JOIN obra_fotografia ON obra_fotografia.obra_id = obra.id
     WHERE venta.tipo <> 'reserva' AND venta.fecha_venta >= ? AND venta.fecha_venta <= ?${y(deVenta)}
     ORDER BY venta.fecha_venta, venta.id`,
    [filtros.desde, filtros.hasta, ...paramsVenta],
  );

  // Cliente, asesor y liquidacion son datos de una operacion: al filtrar por ellos, las bajas no corresponden.
  if (filtros.clienteId || filtros.asesor || filtros.estadoLiquidacion) return operaciones;

  const bajas = await db.query<SalidaRow>(
    `SELECT 'copia-' || ejemplar.id as clave, ejemplar.estado as tipo, ejemplar.fecha_salida as fecha,
            artista.nombre_completo as artista, obra.titulo as obra, ejemplar.numero as serie, ${TECNICA} as tecnica,
            NULL as asesor_venta, NULL as valor_venta, NULL as moneda, NULL as monto_comision, NULL as monto_neto_artista,
            ${COSTOS_COPIA} as costos_asociados, NULL as estado_liquidacion, NULL as droit_suite_monto
     FROM ejemplar
     JOIN obra ON obra.id = ejemplar.obra_id
     JOIN artista ON artista.id = obra.artista_id
     LEFT JOIN obra_detalle ON obra_detalle.obra_id = obra.id
     LEFT JOIN obra_fotografia ON obra_fotografia.obra_id = obra.id
     WHERE ${COPIA_SIN_OPERACION}
       AND (ejemplar.fecha_salida IS NULL OR (ejemplar.fecha_salida >= ? AND ejemplar.fecha_salida <= ?))${y(comunes)}
     ORDER BY obra.titulo COLLATE NOCASE, ejemplar.tipo, ejemplar.indice`,
    [filtros.desde, filtros.hasta, ...paramsComunes],
  );

  const orden = (s: SalidaRow) => s.fecha ?? "9999-99-99";
  return [...operaciones, ...bajas].sort((a, b) => (orden(a) < orden(b) ? -1 : orden(a) > orden(b) ? 1 : 0));
}
